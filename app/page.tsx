import { DeviceCarousel } from "@/components/device-carousel"
import { GradientBackground } from "@/components/gradient-background"
import { getAlbumSummaries } from "@/lib/albums"

export default function Home() {
  return (
    <main className="relative h-screen w-full overflow-hidden bg-[#1a1a1a] flex items-center justify-center">
      <GradientBackground />
      <DeviceCarousel albums={getAlbumSummaries()} />
    </main>
  )
}
