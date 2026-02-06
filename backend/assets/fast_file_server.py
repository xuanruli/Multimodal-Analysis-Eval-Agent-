import os
from datetime import datetime
from pathlib import Path

import uvicorn
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health():
    return {"status": "ok"}

@app.get("/files")
async def list_files(path: str = "."):
    """List files in the given directory (relative to current working dir)."""
    try:
        target_path = Path(path).resolve()
        if not target_path.exists():
             return []
        
        results = []
        for entry in os.scandir(target_path):
            try:
                stat = entry.stat()
                results.append({
                    "name": entry.name,
                    "type": "directory" if entry.is_dir() else entry.name.split('.')[-1] if '.' in entry.name else "file",
                    "size": stat.st_size,
                    "mtime": stat.st_mtime,
                    "isDirectory": entry.is_dir()
                })
            except OSError:
                continue
                
        return sorted(results, key=lambda x: (not x["isDirectory"], x["name"]))
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/files/content")
async def get_file_content(path: str):
    """Serve file content."""
    target_path = Path(path).resolve()
    
    if not target_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    if not target_path.is_file():
        raise HTTPException(status_code=400, detail="Not a file")
        
    return FileResponse(target_path)

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8080)
