'use client';

import {useRouter} from "next/navigation";
import { resetAuthCookies } from '../lib/actions'
import {Button} from "@/app/components/forms/Button";

const LogoutButton:React.FC = () => {
  const router = useRouter();
  const submitLogOut = async () => {
    await resetAuthCookies();
    router.push('/');
    router.refresh();
  }
  return (<Button variant="outline"  size="md" onClick={submitLogOut}>Log out</Button>)
}
export default LogoutButton;