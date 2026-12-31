"""Care request contracts. Field names match frontend/src/types/index.ts."""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

Gesture = Literal["Assistance", "Water", "Food", "Comfort", "Discomfort"]
Status = Literal["Pending", "Acknowledged", "In Progress", "Completed", "Cancelled", "Invalid"]
Source = Literal["Gesture", "Manual"]


class TimelineEvent(BaseModel):
    status: Status | Literal["Created", "Note"]
    at: datetime
    by: str
    detail: str | None = None


class RequestCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", json_schema_extra={"examples": [{
        "bedId": "A-101-1", "patientRef": "PT-001", "wardId": "A", "roomNumber": "101",
        "bedNumber": "1", "requestType": "Water", "gestureType": "Water",
        "source": "Gesture", "confidence": 0.94}]})
    bedId: str = Field(min_length=1, max_length=64)
    patientRef: str = Field(min_length=1, max_length=64)
    wardId: str = Field(min_length=1, max_length=16)
    roomNumber: str = Field(min_length=1, max_length=16)
    bedNumber: str = Field(min_length=1, max_length=16)
    requestType: Gesture
    gestureType: Gesture | None
    source: Source
    confidence: float | None = Field(ge=0, le=1, allow_inf_nan=False)
    note: str | None = Field(None, max_length=500)

    @model_validator(mode="after")
    def consistent(self):
        if self.source == "Gesture":
            if self.gestureType != self.requestType or self.confidence is None:
                raise ValueError("Gesture requests need a matching gestureType and confidence")
        elif self.gestureType is not None or self.confidence is not None:
            raise ValueError("Manual requests must have null gestureType and confidence")
        return self


class CareRequest(RequestCreate):
    id: str
    status: Status
    createdAt: datetime
    acknowledgedAt: datetime | None = None
    inProgressAt: datetime | None = None
    completedAt: datetime | None = None
    acknowledgedBy: str | None = None
    timeline: list[TimelineEvent] = []


class StatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Status
    by: str = Field(min_length=1, max_length=64)
