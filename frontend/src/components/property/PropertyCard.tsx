import { useEffect, useState } from "react";
import { Heart, Star, ChevronLeft, ChevronRight, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Property } from "@/types";
import { formatCurrency } from "@/utils/formatCurrency";

interface PropertyCardProps {
  property: Property;
  groupSize?: number;
  showPerPerson?: boolean;
  onWishlistToggle?: (id: string) => void;
  isWishlisted?: boolean;
}

// Verified-loading fallback photo, then an inline SVG placeholder (never fails).
const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80";
const PLACEHOLDER_IMAGE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#475569"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><text x="400" y="310" font-family="sans-serif" font-size="28" fill="#cbd5e1" text-anchor="middle">SplitsVilla</text></svg>'
)}`;

export default function PropertyCard({ property, groupSize, showPerPerson, onWishlistToggle, isWishlisted = false }: PropertyCardProps) {
  const navigate = useNavigate();
  const [currentImage, setCurrentImage] = useState(0);

  // Reset carousel when the card is reused for a different property
  useEffect(() => {
    setCurrentImage(0);
  }, [property.id]);

  // Some listings have no images (or dead URLs) — never render a broken img.
  const imageList = (property.images ?? []).filter((src): src is string => Boolean(src));
  const images = imageList.length ? imageList : [FALLBACK_IMAGE];
  const safeIndex = images[currentImage] ? currentImage : 0;

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.dataset.fallbackStage && img.src !== FALLBACK_IMAGE) {
      img.dataset.fallbackStage = "external";
      img.src = FALLBACK_IMAGE;
    } else if (img.dataset.fallbackStage !== "svg") {
      img.dataset.fallbackStage = "svg";
      img.src = PLACEHOLDER_IMAGE;
    }
  };

  const perPerson = groupSize && groupSize > 1 ? Math.round(property.pricePerNight / groupSize) : null;

  return (
    <div className="group cursor-pointer" onClick={() => navigate(`/properties/${property.id}`)}>
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
        <img
          key={safeIndex}
          src={images[safeIndex]}
          alt={property.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
          onError={handleImageError}
        />
        {/* Heart */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onWishlistToggle?.(property.id);
          }}
          className="absolute right-3 top-3 z-10"
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart className={`h-6 w-6 drop-shadow-md transition-colors ${isWishlisted ? "fill-primary text-primary" : "fill-foreground/30 text-card"}`} />
        </button>
        {/* Image nav */}
        {images.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); setCurrentImage((p) => (p === 0 ? images.length - 1 : p - 1)); }}
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-card/80 p-1 opacity-0 transition-opacity group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4 text-foreground" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setCurrentImage((p) => (p === images.length - 1 ? 0 : p + 1)); }}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-card/80 p-1 opacity-0 transition-opacity group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4 text-foreground" />
            </button>
          </>
        )}
        {/* Dots */}
        {images.length > 1 && (
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
            {images.map((_, i) => (
              <div key={i} className={`h-1.5 w-1.5 rounded-full transition-colors ${i === currentImage ? "bg-card" : "bg-card/50"}`} />
            ))}
          </div>
        )}
        {/* Group deal badge */}
        {showPerPerson && perPerson && property.maxGuests >= 4 && (
          <div className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-primary px-2.5 py-1">
            <Users className="h-3 w-3 text-primary-foreground" />
            <span className="text-xs font-semibold text-primary-foreground">Group Deal</span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="mt-3 space-y-1">
        <div className="flex items-start justify-between">
          <h3 className="font-heading text-[15px] font-semibold text-foreground line-clamp-1">{property.title}</h3>
          <div className="flex items-center gap-1 shrink-0 ml-2">
            <Star className="h-3.5 w-3.5 fill-foreground text-foreground" />
            <span className="text-sm font-medium text-foreground">{property.rating}</span>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{property.location.city}, {property.location.country}</p>
        <div className="flex items-baseline gap-1.5">
          <span className="font-heading text-[15px] font-bold text-foreground">{formatCurrency(property.pricePerNight)}</span>
          <span className="text-sm text-muted-foreground">night</span>
          {showPerPerson && perPerson && (
            <span className="ml-auto text-sm font-semibold text-primary">{formatCurrency(perPerson)}/person</span>
          )}
        </div>
      </div>
    </div>
  );
}
