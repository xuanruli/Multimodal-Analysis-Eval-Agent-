from langgraph.graph import END, StateGraph
from langgraph.prebuilt import ToolNode

from .state import GraphState


def build_graph(nodes, tools: list) -> StateGraph:
    """Build the LangGraph state graph with standard ToolNode.

    Graph flow:
        [generate] ──┬──► [execute_tools] ──► [handle_outputs] ──┐
                     │                                           │
                     │    ◄──────────────────────────────────────┘
                     │
                     └──► [finish] ──► END

    Args:
        nodes: Nodes instance with node functions.
        tools: List of tools for ToolNode.

    Returns:
        StateGraph (not compiled).
    """
    graph = StateGraph(GraphState)

    graph.add_node("generate", nodes.generate)
    graph.add_node("execute_tools", ToolNode(tools))
    graph.add_node("handle_outputs", nodes.handle_outputs)
    graph.add_node("finish", nodes.finish)

    graph.set_entry_point("generate")
    graph.add_edge("execute_tools", "handle_outputs")
    graph.add_edge("finish", END)

    return graph
