'use client'

import {useState} from "react";
import {useRouter} from "next/navigation";
import Modal from "@/app/components/modals/Modal";
import CustomButton from "@/app/components/forms/CustomButton";
import useSignupModal from "@/app/hooks/useSignupModal";
import apiService from "@/app/services/apiServices";
import {handleLogin} from "@/app/lib/actions";

const SignupModal = () => {
  const router = useRouter();
  const signupModal = useSignupModal();
  const [name, setName] = useState('');
  const [email,setEmail] = useState('');
  const [password1,setPassword1] = useState('');
  const [password2,setPassword2] = useState('');
  const [errors,setErrors] = useState<string[]>([])

  const submitSignup = async () => {
    try {
      const formData = {
        name: name,
        email: email,
        password1: password1,
        password2: password2
      }
      const response = await apiService.postWithoutToken('/api/auth/register', formData);
      if(response.access){
        handleLogin(response.user.pk,response.access,response.refresh);
        signupModal.close();
        router.push('/')
      } else {
        const tmpErrors:string[] = Object.values(response).map((error:any)=>{
          return error;
        })
        setErrors(tmpErrors);
      }
    } catch (error: any) {
      console.error('Signup error:', error);
      if (error.response?.data) {
        const tmpErrors: string[] = [];
        Object.entries(error.response.data).forEach(([key, value]: [string, any]) => {
          if (Array.isArray(value)) {
            tmpErrors.push(`${key}: ${value.join(', ')}`);
          } else {
            tmpErrors.push(`${key}: ${value}`);
          }
        });
        setErrors(tmpErrors);
      } else {
        setErrors([error.message || 'An error occurred during signup']);
      }
    }
  }

  const content = (
      <form action={submitSignup} className="space-y-4">
        <input onChange={(e) => setName(e.target.value)} placeholder="Your name"
               type="text" className="w-full h-[54px] px-4  border border-gray-300 rounded-xl"/>
        <input onChange={(e) => setEmail(e.target.value)} placeholder="Your e-mail address"
               type="email" className="w-full h-[54px] px-4  border border-gray-300 rounded-xl"/>
        <input onChange={(e) => setPassword1(e.target.value)} placeholder="Your password"
               type="password" className="w-full h-[54px] px-4  border border-gray-300 rounded-xl"/>
        <input onChange={(e) => setPassword2(e.target.value)} placeholder="Repeat password"
               type="password" className="w-full h-[54px] px-4  border border-gray-300 rounded-xl"/>

        {errors.map((error, index) => {
              return (
                  <div className="p-5 bg-red-500 text-white rounded-xl opacity-80"
                       key={`error_${index}`}>
                    {error}
                  </div>
              )
            }
        )
        }

        <CustomButton label="Sign up" onClick={submitSignup}/>
      </form>
  )

  return(
      <Modal label="Sign up" close={signupModal.close} content={content} isOpen={signupModal.isOpen}/>
  )
}

export default SignupModal;