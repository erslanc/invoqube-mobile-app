import logging

from django.core.cache import cache
from django.db import connection
from ninja import Router

logger = logging.getLogger(__name__)

health_router = Router()


def check_database():
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")


def check_cache():
    cache.set("health:ping", "pong", 10)
    if cache.get("health:ping") != "pong":
        raise RuntimeError("cache read-back failed")


CHECKS = {"database": check_database, "cache": check_cache}


@health_router.get("", auth=None, response={200: dict, 503: dict})
def health(request):
    """Liveness of the API and its dependencies, for monitoring and smoke tests"""
    results = {}
    for name, check in CHECKS.items():
        try:
            check()
            results[name] = "ok"
        except Exception:
            # Details go to the log only; the endpoint is public
            logger.exception("Health check %s failed", name)
            results[name] = "error"

    healthy = all(result == "ok" for result in results.values())
    return (200 if healthy else 503), {"status": "ok" if healthy else "error", "checks": results}
