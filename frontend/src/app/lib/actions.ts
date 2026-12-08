'use server';

import {cookies} from "next/headers";
import apiService from "@/app/services/apiServices";

// Secure cookies are only sent over HTTPS, so enable them only where the site is served over TLS
const secureCookies = process.env.COOKIE_SECURE === 'true';


export async function handleRefresh() {
  try {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) return null;

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/token/refresh/`, {
      method: 'POST',
      body: JSON.stringify({ refresh: refreshToken }),
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });

    const json = await response.json();

    if (json.access) {
      const cookieStore = await cookies();
      cookieStore.set('session_access_token', json.access, {
        httpOnly: true,
        secure: secureCookies,
        maxAge: Number(process.env.ACCESS_TOKEN_EXPIRY),
        sameSite: 'lax',
        path: '/',
      });
      return json.access;
    } else {
      resetAuthCookies();
      return null;
    }
  } catch (error) {
    resetAuthCookies();
    return null;
  }
}

export async function handleLogin(userId:string,accessToken:string,refreshToken:string){
  const cookieStore = await cookies();
  cookieStore.set('session_userid',userId,{
    httpOnly:true,
    secure:secureCookies,
    sameSite: 'lax',
    maxAge:Number(process.env.REFRESH_TOKEN_EXPIRY),
    path:'/'
  });

  cookieStore.set('session_access_token',accessToken,{
    httpOnly:true,
    secure:secureCookies,
    sameSite: 'lax',
    maxAge:Number(process.env.ACCESS_TOKEN_EXPIRY),
    path:'/'
  });

  cookieStore.set('session_refresh_token',refreshToken,{
    httpOnly:true,
    secure:secureCookies,
    sameSite: 'lax',
    maxAge:Number(process.env.REFRESH_TOKEN_EXPIRY),
    path:'/'
  });
}

export async function resetAuthCookies(){
  const cookieStore = await cookies();

  cookieStore.set('session_userid', '', { path: '/', expires: new Date(0) });
  cookieStore.set('session_access_token', '', { path: '/', expires: new Date(0) });
  cookieStore.set('session_refresh_token', '', { path: '/', expires: new Date(0) });
}

export async function getUserId() {
  const cookieStore = await cookies();
  const userId = cookieStore.get('session_userid')?.value;
  return userId ?? null;
}

export async function getAccessToken(){
  const cookieStore = await cookies();
  let accessToken = cookieStore.get('session_access_token')?.value;

  if(!accessToken){
    const refreshToken = cookieStore.get('session_refresh_token')?.value;

    if (!refreshToken) {
      return null;
    }
    await handleRefresh();
    accessToken = cookieStore.get('session_access_token')?.value;

  }

  return accessToken ?? null;
}


async function getRefreshToken() {
  const cookieStore = await cookies();
  return cookieStore.get('session_refresh_token')?.value;
}
export type MarkAsPaidResponse = {
  id: string;
  invoice_number: string;
  status: 'paid';
  updated_at: string | null;
};

export const markInvoiceAsPaid = async (
  invoiceId: string
): Promise<MarkAsPaidResponse> => {
  return apiService.post(
    `/api/invoices/${invoiceId}/mark-paid`, {}
  );
};