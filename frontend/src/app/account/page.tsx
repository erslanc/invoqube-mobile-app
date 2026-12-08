'use client'

import {useState, useEffect, ChangeEvent} from 'react';
import Image from 'next/image';
import apiService from "@/app/services/apiServices";
import {UserType} from "@/app/lib/types";
import {useRouter} from "next/navigation";
import LogoutButton from "@/app/components/LogoutButton";
import {Button} from "@/app/components/forms/Button";


const AccountPage = () => {
  const [user, setUser] = useState<UserType | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    description: '',
    business_name: '',
    vat_number: '',
    registration_number: '',
    address: '',
    city: '',
    postal_code: '',
    country: '',
    phone: '',
  });
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string>('/no_pfp.png');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const router = useRouter();

  useEffect(() => {
    const fetchUser = async () => {
      const userid = localStorage.getItem('user_id');
      if (!userid) {
        router.push('/login');
        return;
      }
      const userData: UserType = await apiService.get(`/api/auth/${userid}/`);
      setUser(userData);
      setFormData({
        name: userData.name || '',
        email: userData.email || '',
        description: userData.description || '',
        business_name: userData.business_name || '',
        vat_number: userData.vat_number || '',
        registration_number: userData.registration_number || '',
        address: userData.address || '',
        city: userData.city || '',
        postal_code: userData.postal_code || '',
        country: userData.country || '',
        phone: userData.phone || '',
      });
      setAvatarUrl(userData.avatar_url ? userData.avatar_url : '/no_pfp.png');
    };
    fetchUser();
  }, [router]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const setImage = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      const image = event.target.files[0];
      setAvatar(image);
      setAvatarUrl(URL.createObjectURL(image));
    }
  };

  const handleSave = async () => {
    setStatus('loading');
    const data = new FormData();
    data.append('name', formData.name);
    data.append('email', formData.email);
    data.append('description', formData.description);
    data.append('business_name', formData.business_name);
    data.append('vat_number', formData.vat_number);
    data.append('registration_number', formData.registration_number);
    data.append('address', formData.address);
    data.append('city', formData.city);
    data.append('postal_code', formData.postal_code);
    data.append('country', formData.country);
    data.append('phone', formData.phone);
    if (avatar) data.append('avatar', avatar);

    try {
      const response = await apiService.post(`/api/auth/edit/`, data);
      setUser(response);
      setAvatarUrl(response.avatar_url ? response.avatar_url : '/no_pfp.png');
      setStatus('success');
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving:', error);
      setStatus('error');
    }
  };

  const handleCancel = () => {
    setStatus('idle');
    setIsEditing(false);
    // Reset form data to current user values
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      description: user?.description || '',
      business_name: user?.business_name || '',
      vat_number: user?.vat_number || '',
      registration_number: user?.registration_number || '',
      address: user?.address || '',
      city: user?.city || '',
      postal_code: user?.postal_code || '',
      country: user?.country || '',
      phone: user?.phone || '',
    });
    // Reset avatar to original
    setAvatarUrl(user?.avatar_url ? user.avatar_url : '/no_pfp.png');
    setAvatar(null);
  };

  if (!user) {
    return (
      <main className="max-w-[1500px] mx-auto px-6 pb-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1500px] mx-auto px-6 pb-6">
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-3xl font-bold text-brand">Account Settings</h1>
        {!isEditing ? (
          <Button
            onClick={() => setIsEditing(true)}
            variant='primary' size='md'
          >
            Edit Profile
          </Button>
        ) : (
          <div className="flex gap-3">
            <button
              onClick={() => {
                setIsEditing(false);
                setStatus('idle');
              }}
              className="px-6 py-2 bg-gray-300 hover:bg-gray-400 text-brand font-semibold rounded-lg transition-colors"
            >
              Cancel
            </button>
            <Button
              onClick={handleSave}
              variant='primary'
              size='md'
              disabled={status === 'loading'}
            >
              {status === 'loading' ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        )}
      </div>

      {status === 'success' && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg">
          Profile updated successfully!
        </div>
      )}

      {status === 'error' && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
          Failed to update profile. Please try again.
        </div>
      )}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-brand">Account Details</h2>
        <LogoutButton />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Picture Section */}
        <div className="lg:col-span-1">
          <div className="bg-base-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-brand mb-4">Profile Picture</h2>
            <div className="flex flex-col items-center">
              <div className="w-40 h-40 mb-4">
                <Image
                  width={160}
                  height={160}
                  alt="Profile image"
                  src={avatarUrl}
                  className="rounded-full object-cover w-full h-full border-4 border-accent"
                />
              </div>
              {isEditing && (
                <label className="cursor-pointer px-4 py-2 bg-accent hover:bg-accent-dark text-brand font-semibold rounded-lg transition-colors">
                  <span>Change Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={setImage}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Personal Information */}
        <div className="lg:col-span-2">
          <div className="bg-base-white rounded-xl shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold text-brand mb-4">Personal Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-brand mb-2">Full Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
                  />
                ) : (
                  <p className="text-gray-700">{user.name || 'Not provided'}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-brand mb-2">Email</label>
                <p className="text-gray-700">{user.email}</p>
                <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-brand mb-2">Phone</label>
                {isEditing ? (
                  <input
                      type="text"
                      name="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full p-4 border border-gray-600 rounded-xl"
                  />
                ) : (
                  <p className="text-gray-700">{user.phone || 'Not provided'}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-brand mb-2">Description</label>
                {isEditing ? (
                  <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full p-4 h-[200px] border border-gray-600 rounded-xl"
                  ></textarea>
                ) : (
                  <p className="text-gray-700">{user.description || 'Not provided'}</p>
                )}
              </div>
            </div>
          </div>

          {/* Business Details */}
          <div className="bg-base-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-brand mb-4">Business Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-brand mb-2">Business Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    name="business_name"
                    value={formData.business_name}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
                  />
                ) : (
                  <p className="text-gray-700">{user.business_name || 'Not provided'}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-brand mb-2">VAT Number</label>
                {isEditing ? (
                  <input
                    type="text"
                    name="vat_number"
                    value={formData.vat_number}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
                  />
                ) : (
                  <p className="text-gray-700">{user.vat_number || 'Not provided'}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default AccountPage;
