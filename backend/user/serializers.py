from rest_framework import serializers
from dj_rest_auth.registration.serializers import RegisterSerializer
from dj_rest_auth.serializers import LoginSerializer

from user.models import User


class UserDetailSerializer(serializers.ModelSerializer):
  class Meta:
    model = User
    fields = (
      'id','name','email','avatar_url','description',
      'business_name','vat_number','registration_number',
      'address','city','postal_code','country','phone'
    )


class CustomRegisterSerializer(RegisterSerializer):
    name = serializers.CharField(required=True, max_length=255)
    business_name = serializers.CharField(required=False, max_length=255, allow_blank=True)
    phone = serializers.CharField(required=False, max_length=50, allow_blank=True)
    vat_number = serializers.CharField(required=False, max_length=50, allow_blank=True)
    registration_number = serializers.CharField(required=False, max_length=50, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)
    city = serializers.CharField(required=False, max_length=100, allow_blank=True)
    postal_code = serializers.CharField(required=False, max_length=20, allow_blank=True)
    country = serializers.CharField(required=False, max_length=100, allow_blank=True)

    def get_cleaned_data(self):
        data = super().get_cleaned_data()
        data['name'] = self.validated_data.get('name', '')
        data['business_name'] = self.validated_data.get('business_name', '')
        data['phone'] = self.validated_data.get('phone', '')
        data['vat_number'] = self.validated_data.get('vat_number', '')
        data['registration_number'] = self.validated_data.get('registration_number', '')
        data['address'] = self.validated_data.get('address', '')
        data['city'] = self.validated_data.get('city', '')
        data['postal_code'] = self.validated_data.get('postal_code', '')
        data['country'] = self.validated_data.get('country', '')
        return data

    def save(self, request):
        user = super().save(request)
        user.name = self.validated_data.get('name', '')
        user.business_name = self.validated_data.get('business_name', '')
        user.phone = self.validated_data.get('phone', '')
        user.vat_number = self.validated_data.get('vat_number', '')
        user.registration_number = self.validated_data.get('registration_number', '')
        user.address = self.validated_data.get('address', '')
        user.city = self.validated_data.get('city', '')
        user.postal_code = self.validated_data.get('postal_code', '')
        user.country = self.validated_data.get('country', '')
        user.save()
        return user


class CustomLoginSerializer(LoginSerializer):
    username = None
    email = serializers.EmailField(required=True)
    password = serializers.CharField(style={'input_type': 'password'})