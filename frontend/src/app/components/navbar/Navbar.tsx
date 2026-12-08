'use client';

import Link from "next/link";
import Image from "next/image";
import CentralBar from "@/app/components/navbar/CentralBar";
import MobileMenu from "@/app/components/navbar/MobileMenu";
import { useEffect, useState } from "react";

const Navbar = () => {
    const [userId, setUserId] = useState<string | null>(null);

    useEffect(() => {
        // Get user ID from localStorage
        const storedUserId = localStorage.getItem('user_id');
        setUserId(storedUserId);
    }, []);

    return(<nav className="w-full fixed top-0 left-0 py-2 md:py-6 bg-white z-10 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)] md:border-b md:shadow-none">
        <div className="max-w-[1500px] mx-auto px-4 md:px-6">
            <div className="flex justify-between items-center">
                {/* Mobile Menu - Left Side on mobile only */}
                <div className="lg:hidden">
                    <MobileMenu userId={userId} />
                </div>

                {/* Logo - Center on mobile, normal position on desktop */}
                <Link href="/dashboard" className="absolute left-1/2 -translate-x-1/2 -ml-[15px] lg:static lg:translate-x-0 lg:ml-0">
                    <div className="flex flex-row items-center ml-[15px] lg:ml-0">
                    <Image
                        src="/invoice.png"
                        alt="Invoqube logo"
                        width={30}
                        height={30}
                    />
                        <h2 className="text-lg md:text-xl ml-2 md:ml-3 text-accent font-semibold">Invoqube</h2>
                    </div>
                </Link>

                {/* Spacer for mobile to balance layout */}
                <div className="lg:hidden w-10"></div>

                {/* Desktop Navigation */}
                <div className="hidden lg:flex space-x-6">
                    <CentralBar/>
                </div>

            </div>
        </div>
    </nav>)
}

export default Navbar;