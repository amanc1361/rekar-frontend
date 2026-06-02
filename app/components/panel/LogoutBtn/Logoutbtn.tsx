'use client';

import { useRouter } from 'next/navigation';
import React from 'react';
import { LogOutIcon } from 'lucide-react';
import { signOut } from 'next-auth/react';

const Logoutbtn: React.FC = () => {
  const router = useRouter();

  const logout = async () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    await signOut({ redirect: false });
    router.push('/');
  };

  return (
    <button
      onClick={logout}
      className="flex flex-row gap-2 bg-red-500 px-5 py-3 rounded-md"
    >
      <LogOutIcon />
      <div>خروج از حساب</div>
    </button>
  );
};

export default Logoutbtn;
