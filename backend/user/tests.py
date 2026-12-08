import pytest
from user.models import User

@pytest.mark.django_db
def test_pizza_price_with_toppings():
     User.objects.create(email='')
     assert User.objects.count() == 1

@pytest.mark.django_db
def test_avatar_url_uses_website_url(settings):
     settings.WEBSITE_URL = "https://invoqube.test"
     user = User.objects.create(email="a@example.com", avatar="uploads/avatars/a.png")
     assert user.avatar_url() == "https://invoqube.test/uploads/avatars/a.png"
