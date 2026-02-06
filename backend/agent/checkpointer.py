from collections.abc import Callable
from typing import Any

import modal
from langgraph.checkpoint.memory import MemorySaver


class ModalDictSaver(MemorySaver):
    """LangGraph checkpointer with generation_id validation for cancel support."""

    def __init__(
        self,
        dict_name: str = "langgraph-checkpoints",
        generation_ids_getter: Callable[[], modal.Dict] | None = None,
    ):
        super().__init__()
        self.dict_name = dict_name
        self._modal_dict: modal.Dict | None = None
        self._generation_ids_getter = generation_ids_getter

    @property
    def modal_dict(self) -> modal.Dict:
        """Lazy initialization of Modal Dict."""
        if self._modal_dict is None:
            self._modal_dict = modal.Dict.from_name(self.dict_name, create_if_missing=True)
        return self._modal_dict

    def _is_stale(self, config: dict[str, Any]) -> bool:
        if not self._generation_ids_getter:
            return False
        try:
            thread_id = config["configurable"]["thread_id"]
            request_gen_id = config["configurable"].get("generation_id")
            if not request_gen_id:
                return False

            gen_dict = self._generation_ids_getter()
            current = gen_dict.get(thread_id)
            current_gen_id = current.get("gen_id") if current else None

            if current_gen_id and current_gen_id != request_gen_id:
                print(f"  [STALE] Discarding: {request_gen_id} != {current_gen_id}")
                return True
        except Exception:
            pass
        return False

    def _sync_to_modal(self, thread_id: str) -> None:
        """Sync all in-memory storage to Modal Dict for a thread."""
        if thread_id in self.storage:
            self.modal_dict.put(f"storage:{thread_id}", dict(self.storage[thread_id]))

        thread_writes = {k: v for k, v in self.writes.items() if k[0] == thread_id}
        if thread_writes:
            self.modal_dict.put(f"writes:{thread_id}", dict(thread_writes))

        thread_blobs = {k: v for k, v in self.blobs.items() if k[0] == thread_id}
        if thread_blobs:
            self.modal_dict.put(f"blobs:{thread_id}", dict(thread_blobs))

    def _sync_from_modal(self, thread_id: str) -> None:
        """Sync from Modal Dict to in-memory storage for a thread."""
        storage_data = self.modal_dict.get(f"storage:{thread_id}")
        if storage_data is not None:
            self.storage[thread_id] = storage_data

        writes_data = self.modal_dict.get(f"writes:{thread_id}")
        if writes_data is not None:
            self.writes.update(writes_data)

        blobs_data = self.modal_dict.get(f"blobs:{thread_id}")
        if blobs_data is not None:
            self.blobs.update(blobs_data)

    def get_tuple(self, config: dict[str, Any]):
        """Get checkpoint, syncing from Modal Dict first."""
        thread_id = config["configurable"]["thread_id"]
        self._sync_from_modal(thread_id)
        return super().get_tuple(config)

    def put(self, config: dict[str, Any], checkpoint, metadata, new_versions):
        """Store checkpoint, syncing to Modal Dict after. Discards if stale."""
        if self._is_stale(config):
            return config
        result = super().put(config, checkpoint, metadata, new_versions)
        self._sync_to_modal(config["configurable"]["thread_id"])
        return result

    def put_writes(self, config: dict[str, Any], writes, task_id: str, task_path: str = ""):
        """Store writes, syncing to Modal Dict after. Discards if stale."""
        if self._is_stale(config):
            return None
        result = super().put_writes(config, writes, task_id, task_path)
        self._sync_to_modal(config["configurable"]["thread_id"])
        return result

    async def aget_tuple(self, config: dict[str, Any]):
        """Async get checkpoint."""
        thread_id = config["configurable"]["thread_id"]

        storage_data = await self.modal_dict.get.aio(f"storage:{thread_id}")
        if storage_data is not None:
            self.storage[thread_id] = storage_data

        writes_data = await self.modal_dict.get.aio(f"writes:{thread_id}")
        if writes_data is not None:
            self.writes.update(writes_data)

        blobs_data = await self.modal_dict.get.aio(f"blobs:{thread_id}")
        if blobs_data is not None:
            self.blobs.update(blobs_data)

        return super().get_tuple(config)

    async def aput(self, config: dict[str, Any], checkpoint, metadata, new_versions):
        """Async store checkpoint. Discards if stale."""
        if self._is_stale(config):
            return config

        thread_id = config["configurable"]["thread_id"]
        result = super().put(config, checkpoint, metadata, new_versions)

        if thread_id in self.storage:
            await self.modal_dict.put.aio(f"storage:{thread_id}", dict(self.storage[thread_id]))

        thread_writes = {k: v for k, v in self.writes.items() if k[0] == thread_id}
        if thread_writes:
            await self.modal_dict.put.aio(f"writes:{thread_id}", dict(thread_writes))

        thread_blobs = {k: v for k, v in self.blobs.items() if k[0] == thread_id}
        if thread_blobs:
            await self.modal_dict.put.aio(f"blobs:{thread_id}", dict(thread_blobs))

        return result

    async def aput_writes(self, config: dict[str, Any], writes, task_id: str, task_path: str = ""):
        """Async store writes. Discards if stale."""
        if self._is_stale(config):
            return None

        thread_id = config["configurable"]["thread_id"]
        result = super().put_writes(config, writes, task_id, task_path)

        if thread_id in self.storage:
            await self.modal_dict.put.aio(f"storage:{thread_id}", dict(self.storage[thread_id]))

        thread_writes = {k: v for k, v in self.writes.items() if k[0] == thread_id}
        if thread_writes:
            await self.modal_dict.put.aio(f"writes:{thread_id}", dict(thread_writes))

        thread_blobs = {k: v for k, v in self.blobs.items() if k[0] == thread_id}
        if thread_blobs:
            await self.modal_dict.put.aio(f"blobs:{thread_id}", dict(thread_blobs))

        return result
