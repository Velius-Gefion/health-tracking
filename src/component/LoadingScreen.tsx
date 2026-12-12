import { LoaderCircle } from "lucide-react";
import Image from "next/image"
import logo from "@/src/component/assets/anhs-logo.png"

export default function LoadingScreen () {
    return (
        <div className="flex flex-1 flex-col gap-3 items-center justify-center min-h-screen bg-surface">
            <Image
                src={logo}
                alt="ANHS Logo"
                width={100}
                height={100}
            />
            <p className="font-semibold">ANHS Patient Portal</p>
            <LoaderCircle className="animate-spin size-10 text-info-ink"/>
        </div>
    )
}