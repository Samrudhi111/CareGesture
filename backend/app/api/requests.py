"""Contracts only. Persistence arrives in Stage 7; nothing is stored here."""
from fastapi import APIRouter

from app.core.exceptions import APIError
from app.schemas.request import CareRequest, RequestCreate, StatusUpdate

router = APIRouter(prefix="/api/requests", tags=["requests (contract only, Stage 7)"])
PENDING = {501: {"description": "Not implemented until Stage 7"}}


def _not_implemented():
    raise APIError(501, "not_implemented",
                   "Request storage is not implemented yet. Nothing was saved or read.")


@router.post("", response_model=CareRequest, status_code=201, responses=PENDING)
def create_request(body: RequestCreate):
    _not_implemented()


@router.get("", response_model=list[CareRequest], responses=PENDING)
def list_requests():
    _not_implemented()


@router.patch("/{request_id}/status", response_model=CareRequest, responses=PENDING)
def update_status(request_id: str, body: StatusUpdate):
    _not_implemented()
