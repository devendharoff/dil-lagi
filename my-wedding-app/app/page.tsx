import { ArrowUpRight, Camera } from "lucide-react";
import { ImageStreamHero, type StreamImage } from "@/components/ui/image-stream-hero";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const WORK_IMAGES: StreamImage[] = [
  { src: "/images/indian-weddings/pheras-royal.jpg", alt: "Twilight Pheras at a royal Udaipur courtyard" },
  { src: "/images/indian-weddings/haldi-joy.jpg", alt: "Sunlit marigold Haldi celebration" },
  { src: "/images/indian-weddings/mehendi-bridal.jpg", alt: "Candid bridal Mehendi laughter" },
  { src: "/images/indian-weddings/sangeet-night.jpg", alt: "Jaipur palace Sangeet dance night" },
  { src: "/images/indian-weddings/baraat-golden.jpg", alt: "Golden-hour Baraat procession" },
  { src: "/images/indian-weddings/varmala-sunset.jpg", alt: "Sunset Varmala garland exchange" },
  { src: "/images/indian-weddings/bridal-portrait.jpg", alt: "Crimson Banarasi bridal portrait" },
  { src: "/images/indian-weddings/couple-haveli.jpg", alt: "Historic Jaipur haveli couple portrait" },
  { src: "/images/indian-weddings/kerala-wedding.jpg", alt: "Kerala backwaters Kanjeevaram wedding" },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#eaf7ff] px-4 py-12 text-[#1f1f1f] sm:px-8 md:py-20">
      <section aria-label="Work Showcase" className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#1f1f1f]/15 bg-white/70 px-4 py-1.5 text-xs font-medium uppercase tracking-widest">
            <Camera className="h-3.5 w-3.5" />
            <span>Dil Lagi Photography — Work Showcase</span>
          </div>
          <a
            href="#inquire"
            className={cn(buttonVariants({ variant: "outline" }), "rounded-full border-[#1f1f1f]/20 bg-white/80")}
          >
            Book Your Dates
            <ArrowUpRight className="ml-1.5 h-4 w-4" />
          </a>
        </div>

        <ImageStreamHero
          images={WORK_IMAGES}
          cards={9}
          speed={18}
          axis={55}
          className="h-[460px] w-full rounded-2xl border border-[#1f1f1f]/10 bg-gradient-to-b from-white/90 to-[#d9effd] sm:h-[580px]"
        >
          <div className="relative z-10 flex h-full flex-col items-center justify-between py-10 text-center sm:py-14">
            <div className="px-6">
              <h1 className="text-balance text-3xl font-bold tracking-tight text-[#1f1f1f] sm:text-5xl">
                Your stories,
                <br />
                front and centre.
              </h1>
            </div>
            <p className="max-w-md text-balance rounded-full border border-[#1f1f1f]/10 bg-[#eaf7ff]/85 px-5 py-2.5 text-xs text-[#1f1f1f]/80 backdrop-blur-md sm:text-sm">
              Wedding, Cinematography &amp; Candid Photography — Hyderabad &amp; Worldwide.
            </p>
          </div>
        </ImageStreamHero>
      </section>
    </main>
  );
}
