import Image from "next/image";
import Link from "next/link";

export type BrandLogoVariant = "wordmark" | "icon";
export type BrandLogoSize = "sm" | "md" | "lg";

const WORDMARK_SIZE_CLASSES: Record<BrandLogoSize, string> = {
  sm: "h-auto w-[132px] sm:w-[148px]",
  md: "h-auto w-[144px] sm:w-[168px]",
  lg: "h-auto w-[144px] md:w-[188px]",
};

const ICON_SIZE_CLASSES: Record<BrandLogoSize, string> = {
  sm: "h-6 w-6",
  md: "h-7 w-7",
  lg: "h-8 w-8",
};

export function BrandLogo({
  variant = "wordmark",
  size = "md",
  href,
  alt = "CNPassengers",
  priority = false,
  className = "",
}: {
  variant?: BrandLogoVariant;
  size?: BrandLogoSize;
  href?: string | null;
  alt?: string;
  priority?: boolean;
  className?: string;
}) {
  const imageNode =
    variant === "icon" ? (
      <Image
        src="/images/icon.svg"
        alt={alt}
        width={64}
        height={64}
        unoptimized
        priority={priority}
        className={`shrink-0 object-contain ${ICON_SIZE_CLASSES[size]} ${className}`.trim()}
      />
    ) : (
      <Image
        src="/images/logo.png"
        alt={alt}
        width={2125}
        height={405}
        priority={priority}
        className={`block shrink-0 object-contain ${WORDMARK_SIZE_CLASSES[size]} ${className}`.trim()}
      />
    );

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex shrink-0 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#142D3B]"
      >
        {imageNode}
      </Link>
    );
  }

  return imageNode;
}
