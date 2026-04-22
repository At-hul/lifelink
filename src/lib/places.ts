export type PlaceHospital = {
  placeId: string;
  name: string;
  address: string;
  city: string;
  phone?: string;
  rating?: number;
  photoUrl?: string;
  source: "google";
};

export async function searchHospitalsByCity(city: string): Promise<PlaceHospital[]> {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY;
  if (!apiKey || apiKey === "AIza...") return [];

  try {
    const query = encodeURIComponent(`hospitals in ${city}`);
    const fields = "place_id,name,formatted_address,formatted_phone_number,rating,photos";
    const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${query}&type=hospital&fields=${fields}&key=${apiKey}`;

    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return [];

    const data = await res.json();
    if (data.status !== "OK") return [];

    return (data.results ?? []).slice(0, 6).map((place: Record<string, unknown>) => {
      const photo = (place.photos as Array<{ photo_reference: string }>)?.[0];
      const photoUrl = photo
        ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${photo.photo_reference}&key=${apiKey}`
        : undefined;

      const address = (place.formatted_address as string) ?? "";
      const cityFromAddress = address.split(",").slice(-3, -2).join("").trim();

      return {
        placeId: place.place_id as string,
        name: place.name as string,
        address,
        city: cityFromAddress || city,
        phone: place.formatted_phone_number as string | undefined,
        rating: place.rating as number | undefined,
        photoUrl,
        source: "google" as const,
      };
    });
  } catch {
    return [];
  }
}
