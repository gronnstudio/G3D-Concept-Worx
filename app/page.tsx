import Diepte from "@/components/Diepte";
import Cursor from "@/components/Cursor";
import Dock from "@/components/Dock";
import Schuif from "@/components/Schuif";
import Stappen from "@/components/Stappen";
import { PullToRefresh } from "@/components/Vernieuw";

/** `?hero=2`: voorstel voor een nieuwe opening, naast de huidige. */
export default async function Page({ searchParams }: { searchParams: Promise<{ hero?: string }> }) {
  const { hero } = await searchParams;
  return (
    <main>
      <Diepte opening={hero === "2" ? 2 : hero === "3" ? 3 : 0} />
      <Stappen />
      <Dock />
      <Schuif />
      <Cursor />
      <PullToRefresh />
    </main>
  );
}
