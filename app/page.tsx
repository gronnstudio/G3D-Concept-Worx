import Diepte from "@/components/Diepte";
import Cursor from "@/components/Cursor";
import Schuif from "@/components/Schuif";
import Stappen from "@/components/Stappen";

export default function Page() {
  return (
    <main>
      <Diepte />
      <Stappen />
      <Schuif />
      <Cursor />
    </main>
  );
}
