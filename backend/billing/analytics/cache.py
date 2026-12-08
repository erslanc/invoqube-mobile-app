from django.core.cache import cache

ANALYTICS_CACHE_TTL = 60 * 5


def analytics_cache_key(user_id):
    return f"analytics:{user_id}"


def invalidate_analytics(user_id):
    if user_id is not None:
        cache.delete(analytics_cache_key(user_id))
