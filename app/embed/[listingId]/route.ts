import { site } from "@/constant/site";
import countries from "world-countries";
import { photosOf } from "@/libs/photos";
import { placeName } from "@/libs/places";
import { withRatings } from "@/libs/ratings";
import { formatRating } from "@/libs/reviews";
import { formatPrice, plural } from "@/libs/format";
import getListingById from "@/actions/getListingById";

// Hosts write these texts, and this page is plain HTML, so they must be escaped
const escape = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (character) => `&#${character.charCodeAt(0)};`
  );

const page = (title: string, body: string, status = 200) =>
  new Response(
    `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escape(title)}</title>
<style>
*{box-sizing:border-box;margin:0}
body{padding:1px;font:15px/1.5 system-ui,sans-serif;color:#222}
.card{display:flex;flex-direction:column;height:calc(100vh - 2px);min-height:240px;overflow:hidden;border:1px solid #ddd;border-radius:20px;background:#fff;color:inherit;text-decoration:none}
.photo{flex:1;min-height:0;overflow:hidden;background:#e5e5e5}
img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .5s cubic-bezier(.22,1,.36,1)}
.card:hover img{transform:scale(1.04)}
.card:focus-visible{outline:2px solid #222;outline-offset:-3px}
.text{padding:16px 20px}
h1{overflow:hidden;font-size:18px;line-height:1.4;text-overflow:ellipsis;white-space:nowrap}
.muted{color:#6a6a6a}
.row{display:flex;justify-content:space-between;gap:12px;margin-top:8px}
.brand{color:#db0b45;font-weight:600}
@media (prefers-reduced-motion:reduce){img{transition:none}}
</style>
</head>
<body>${body}</body>
</html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=0, s-maxage=300",
        // This one page is meant to be shown inside other websites, and it runs no scripts
        "Content-Security-Policy":
          "default-src 'none'; img-src https:; style-src 'unsafe-inline'; frame-ancestors *",
      },
    }
  );

// A small card of one listing, for the "Embed" option of the share window
export async function GET(
  request: Request,
  { params }: { params: Promise<{ listingId: string }> }
) {
  const { listingId } = await params;
  const listing = /^[a-f\d]{24}$/i.test(listingId)
    ? await getListingById({ listingId })
    : null;
  if (!listing) {
    return page(
      "Not available",
      `<a class="card" href="/" target="_blank" rel="noopener"><div class="text"><h1>This place isn’t available</h1><p class="brand">Explore ${site.name}</p></div></a>`,
      404
    );
  }

  const [{ rating }] = await withRatings([listing]);
  const country = countries.find(({ cca2 }) => cca2 === listing.locationValue);
  const place = placeName(listing.city, country?.name.common);
  // Cloudinary makes a smaller copy when asked in the address
  const photo = photosOf(listing)[0].replace(
    /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)/,
    "$1c_fill,w_800,h_600,q_auto,f_auto/"
  );

  return page(
    listing.title,
    `<a class="card" href="/listing/${listing.id}" target="_blank" rel="noopener">
<div class="photo"><img src="${escape(photo)}" alt=""></div>
<div class="text">
<h1>${escape(listing.title)}</h1>
<p class="muted">${escape(place)} · ${plural(listing.guestCount, "guest")} · ${plural(listing.roomCount, "room")}</p>
<p class="row"><span><b>${formatPrice(listing.price)}</b> per night</span>${
      rating ? `<span>★ ${formatRating(rating.average)}</span>` : ""
    }</p>
<p class="row"><span class="brand">See it on ${site.name}</span></p>
</div>
</a>`
  );
}
