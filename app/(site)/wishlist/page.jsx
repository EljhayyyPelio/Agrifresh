import { currentUser } from "@/lib/auth";
import WishlistView from "../../wishlist-view";

export const metadata = { title: "Wishlist — AgriFresh" };

// The page is a shell: the ids live in the visitor's browser, so the list itself is client-side.
export default async function WishlistPage() {
  const user = await currentUser();
  return (
    <main id="main" className="wrap page-main">
      <div className="page-head">
        <h1>Your wishlist</h1>
        <p className="page-lede">Produce you saved for later. Prices and stock are always the latest.</p>
      </div>
      <WishlistView role={user?.role} />
    </main>
  );
}
