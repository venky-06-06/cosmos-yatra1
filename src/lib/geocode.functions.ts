import { createServerFn } from "@tanstack/react-start";

type Place = { city: string; state: string; country: string; formatted: string };

/** Reverse-geocodes coordinates to a real city / state via the Google Maps gateway. */
export const reverseGeocode = createServerFn({ method: "GET" })
  .inputValidator((input: { lat: number; lon: number }) => {
    const lat = Number(input?.lat);
    const lon = Number(input?.lon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new Error("Invalid latitude");
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new Error("Invalid longitude");
    return { lat, lon };
  })
  .handler(async ({ data }): Promise<Place | null> => {
    const lovableKey = process.env['LOVABLE_API_KEY'];
    const mapsKey = process.env['GOOGLE_MAPS_API_KEY'];
    if (!lovableKey || !mapsKey) throw new Error("Google Maps connector credentials missing");

    const url =
      `https://connector-gateway.lovable.dev/google_maps/maps/api/geocode/json` +
      `?latlng=${data.lat},${data.lon}&result_type=locality|administrative_area_level_1|country`;

    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": mapsKey,
      },
    });

    if (res.status === 403) {
      const details: Array<{ reason?: string }> = ((await res.json()) as any)?.error?.details ?? [];
      const reason = details.find((d) => d.reason)?.reason;
      if (reason === "API_KEY_HTTP_REFERRER_BLOCKED")
        throw new Error(
          'Google Maps server key is referrer-restricted. In Google Cloud Console, set the server key\'s application restrictions to "None" or "IP addresses".',
        );
      if (reason === "API_KEY_SERVICE_BLOCKED")
        throw new Error(
          "Google Maps server key does not allow the Geocoding API. Add it to the server key's allowed-APIs list.",
        );
      throw new Error("Google Maps request was denied (403).");
    }

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Geocoding failed [${res.status}]: ${body}`);
    }

    const json = (await res.json()) as {
      status: string;
      results?: { formatted_address: string; address_components: { long_name: string; types: string[] }[] }[];
    };
    const first = json.results?.[0];
    if (!first) return null;

    const pick = (type: string) =>
      json.results
        ?.flatMap((r) => r.address_components)
        .find((c) => c.types.includes(type))?.long_name ?? "";

    return {
      city: pick("locality") || pick("administrative_area_level_2") || "Your area",
      state: pick("administrative_area_level_1") || "",
      country: pick("country") || "",
      formatted: first.formatted_address,
    };
  });
