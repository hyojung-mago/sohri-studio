#!/usr/bin/env python3
"""
Sohri Bridge Server
Lightweight FastAPI adapter that connects the Sohri Authoring Studio front-end
to the local sohri-graph-builder library.

Usage:
    cd sohri-studio
    python -m sohri_bridge.server

Requires: pip install fastapi uvicorn
The sohri-graph-builder package must be importable (see sys.path injection below).
"""
from __future__ import annotations

import logging
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# Make the local sohri-graph-builder importable
# ---------------------------------------------------------------------------
SOHRI_ROOT = Path(__file__).resolve().parent.parent.parent / "sohri-graph-builder"
if SOHRI_ROOT.is_dir() and str(SOHRI_ROOT) not in sys.path:
    sys.path.insert(0, str(SOHRI_ROOT))

from dm.graph.graph_builder import GraphBuilder  # noqa: E402
from dm.graph.toposort import kahn_toposort       # noqa: E402
from dm.core.runtime.graph_info import GraphInfo   # noqa: E402

# Conditional: stage classification (non-critical)
try:
    from dm.core.dialog.stages import StageBasedNodeManager, DialogueStage  # noqa: E402
    HAS_STAGE = True
except Exception:
    HAS_STAGE = False

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("sohri_bridge")

# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------
app = FastAPI(title="Sohri Bridge", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class BuildRequest(BaseModel):
    metadata: Dict[str, Any] = {}
    graph: Dict[str, Any] = {}


class BuildResponse(BaseModel):
    success: bool
    load_ok: bool
    load_error: Optional[str] = None
    validation: Optional[Dict[str, Any]] = None
    cycle_detection: Optional[Dict[str, Any]] = None
    graph_export: Optional[Dict[str, Any]] = None
    stage_classification: Optional[Dict[str, List[str]]] = None
    metadata: Dict[str, Any] = {}


SCENARIO_DIR = SOHRI_ROOT / "dm" / "scenario"
USER_SCENARIO_DIR = Path(__file__).resolve().parent.parent / "user_scenarios"
USER_SCENARIO_DIR.mkdir(exist_ok=True)

import json as _json
from fastapi import HTTPException


def _read_scenario_meta(f: Path, source: str) -> Optional[Dict[str, Any]]:
    try:
        data = _json.loads(f.read_text(encoding="utf-8"))
        meta = data.get("metadata", {})
        return {
            "id": f.stem,
            "filename": f.name,
            "source": source,
            "name": meta.get("name", f.stem),
            "ko_name": meta.get("ko_name", ""),
            "description": meta.get("description", ""),
            "language": meta.get("language", "ko"),
            "version": meta.get("version", ""),
            "node_count": len(data.get("graph", {})),
        }
    except Exception:
        return None


@app.get("/health")
async def health():
    return {"status": "ok", "sohri_root": str(SOHRI_ROOT)}


@app.get("/scenarios")
async def list_scenarios():
    """List user-saved and sohri-graph-builder scenario JSON files."""
    result = []
    for f in sorted(USER_SCENARIO_DIR.glob("*.json")):
        meta = _read_scenario_meta(f, "user")
        if meta:
            result.append(meta)
    if SCENARIO_DIR.is_dir():
        for f in sorted(SCENARIO_DIR.glob("*.json")):
            meta = _read_scenario_meta(f, "sohri")
            if meta:
                result.append(meta)
    return {"scenarios": result}


@app.get("/scenarios/{scenario_id}")
async def get_scenario(scenario_id: str):
    """Return the full JSON of a scenario (user first, then sohri)."""
    for directory in [USER_SCENARIO_DIR, SCENARIO_DIR]:
        path = directory / f"{scenario_id}.json"
        if path.exists():
            return _json.loads(path.read_text(encoding="utf-8"))
    raise HTTPException(status_code=404, detail=f"Scenario '{scenario_id}' not found")


class SaveRequest(BaseModel):
    scenario: Dict[str, Any]


@app.post("/scenarios/save")
async def save_scenario(req: SaveRequest):
    """Persist a user-created scenario JSON to user_scenarios/."""
    meta = req.scenario.get("metadata", {})
    name = meta.get("name", "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="metadata.name is required")
    safe_name = "".join(c if c.isalnum() or c in "_-" else "_" for c in name)
    path = USER_SCENARIO_DIR / f"{safe_name}.json"
    path.write_text(_json.dumps(req.scenario, ensure_ascii=False, indent=2), encoding="utf-8")
    logger.info("Saved user scenario: %s", path)
    return {"ok": True, "id": safe_name, "path": str(path)}


@app.delete("/scenarios/{scenario_id}")
async def delete_scenario(scenario_id: str):
    """Delete a user-saved scenario (sohri built-in scenarios cannot be deleted)."""
    path = USER_SCENARIO_DIR / f"{scenario_id}.json"
    if not path.exists():
        raise HTTPException(status_code=404, detail=f"User scenario '{scenario_id}' not found")
    path.unlink()
    return {"ok": True}


@app.post("/build", response_model=BuildResponse)
async def build(req: BuildRequest):
    """
    Accept a Sohri wrapped scenario dict, run GraphBuilder + validation,
    and return a rich result.
    """
    payload: Dict[str, Any] = {}
    if req.metadata:
        payload["metadata"] = req.metadata
    if req.graph:
        payload["graph"] = req.graph
    if not payload:
        payload = req.graph  # fallback: treat as flat

    gb = GraphBuilder()
    load_report = gb.load_from_dict(payload)

    if not load_report.ok:
        return BuildResponse(
            success=False,
            load_ok=False,
            load_error=load_report.error,
            metadata=gb.metadata,
        )

    validation_report = gb.build_graph()

    validation_dict = {
        "ok": validation_report.ok,
        "errors": validation_report.errors,
        "warnings": validation_report.warnings,
        "start_nodes": validation_report.start_nodes,
        "end_nodes": validation_report.end_nodes,
        "isolated_nodes": validation_report.isolated_nodes,
        "unreachable_nodes": validation_report.unreachable_nodes,
    }

    cycle_result = gb.detect_cycles()
    cycle_dict = {
        "is_dag": cycle_result.success,
        "topological_order": cycle_result.order,
        "cyclic_nodes": cycle_result.cyclic_nodes,
        "start_nodes": cycle_result.start_nodes,
        "end_nodes": cycle_result.end_nodes,
    }

    graph_export = gb.export_graph_info(cycle_result)

    stage_classification = None
    if HAS_STAGE and validation_report.ok:
        try:
            graph_info = GraphInfo(
                graph=gb.graph,
                nodes_info=gb.nodes_info,
                start_nodes=validation_report.start_nodes,
                end_nodes=validation_report.end_nodes,
                system_prompt=gb.system_prompt,
                metadata=gb.metadata,
            )
            manager = StageBasedNodeManager(graph_info)
            groups = manager.classify_all_nodes()
            stage_classification = {
                stage.value: nodes for stage, nodes in groups.items()
            }
        except Exception as e:
            logger.warning("Stage classification failed: %s", e)

    return BuildResponse(
        success=validation_report.ok,
        load_ok=True,
        load_error=None,
        validation=validation_dict,
        cycle_detection=cycle_dict,
        graph_export=graph_export,
        stage_classification=stage_classification,
        metadata=gb.metadata,
    )


def main():
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8377, log_level="info")


if __name__ == "__main__":
    main()
