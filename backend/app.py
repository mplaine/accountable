"""The app: it joins the routes, checks the host name, and turns errors into messages."""

from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as AnyHTTPException
from starlette.middleware.trustedhost import TrustedHostMiddleware

from backend import activities, contacts, dashboard, db, deals, organizations
from backend.records import GONE
from backend.schemas import MESSAGES, FieldError


@asynccontextmanager
async def start(_: FastAPI):
    db.prepare()
    yield


async def json_only(request: Request) -> None:
    """Refuse a form from another website. A browser asks for permission before it sends JSON, and it gets none."""
    kind = request.headers.get("content-type", "").split(";")[0].strip().lower()
    if request.method in ("POST", "PATCH") and kind != "application/json":
        raise HTTPException(415, "Send the change as JSON.")


# FastAPI's own documentation pages load files from the internet, so they stay off.
app = FastAPI(title="Accountable", docs_url=None, redoc_url=None, openapi_url=None, lifespan=start)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])

api = APIRouter(prefix="/api", dependencies=[Depends(json_only)])
for part in (organizations, contacts, deals, activities, dashboard):
    api.include_router(part.router)
app.include_router(api)


def wrong_fields(fields: dict[str, str]) -> JSONResponse:
    return JSONResponse(
        {"message": "Nothing was saved. Correct the marked fields.", "fields": fields}, 422
    )


@app.exception_handler(FieldError)
def field_error(_: Request, error: FieldError) -> JSONResponse:
    return wrong_fields(error.fields)


@app.exception_handler(RequestValidationError)
def validation_error(_: Request, error: RequestValidationError) -> JSONResponse:
    places = [problem["loc"] for problem in error.errors()]
    if any(place[0] == "path" for place in places):
        return JSONResponse({"message": GONE}, 404)
    return wrong_fields(
        {
            name: MESSAGES.get(name, "Correct this value.")
            for _, *names in places
            for name in names[:1]
            if isinstance(name, str)
        }
    )


@app.exception_handler(AnyHTTPException)
def http_error(_: Request, error: AnyHTTPException) -> JSONResponse:
    return JSONResponse({"message": error.detail}, error.status_code, error.headers)


@app.exception_handler(Exception)
def any_error(_: Request, __: Exception) -> JSONResponse:
    return JSONResponse(
        {
            "message": "Accountable could not do this. Nothing changed. Try again. If it fails again, restart Accountable."
        },
        500,
    )
