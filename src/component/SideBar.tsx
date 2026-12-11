import { Logout } from "../app/login/page";
import Image from "next/image"
import Link from "next/link"
import logo from "@/src/component/assets/anhs-logo.png"

export default function Sidebar () {

    return (
        // <aside className="w-64 min-h-screen border-r bg-white flex flex-col justify-between p-4">
        //     <div className="flex h-full flex-col">

            
        //      <div>
        //         {/* logo / title */}
        //     </div>
        //     <nav className="flex flex-col gap-2 mt-4">
        //         {/* links */}
        //     </nav>
        //     <div className="mt-auto pt-4 border-t">
        //         <Logout />
        //     </div>
        //     </div>

        // </aside>
        <div className="w-64 h-screen sticky top-0 shrink-0 border-r bg-white flex flex-col p-4">
            <div>
                {/* logo / title */}
                <Image
                    src={logo}
                    alt="ANHS Logo"
                    width={50}
                    height={50}
                />
            </div>
            <nav className="flex flex-col gap-2 mt-4">
                {/* links */}
                <p>test</p>
                <p>test</p>
                <p>test</p>
                <p>test</p>
                <p>test</p>
                <p>test</p>
            </nav>
            <div className="mt-auto pt-4 border-t">
                <Logout />
            </div>
        </div>
    )
}