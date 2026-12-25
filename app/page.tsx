import Diepte from "@/components/Diepte";
import Cursor from "@/components/Cursor";
import Dock from "@/components/Dock";
import Schuif from "@/components/Schuif";
import Stappen from "@/components/Stappen";

export default function Page() {
  return (
    <main>
      <Diepte />
      <Stappen />
      <Dock />
      <Schuif />
      <Cursor />
    </main>
  );
}
