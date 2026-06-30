import { existsSync } from "node:fs";
import { join } from "node:path";

const requiredFiles = [
  "package.json",
  "package-lock.json",
  "vite.config.ts",
  "src/router.tsx",
  "src/start.ts",
  "src/server.ts",
  "src/routeTree.gen.ts",
  "src/routes/__root.tsx",
];

const missingFiles = requiredFiles.filter((file) => !existsSync(join(process.cwd(), file)));

if (missingFiles.length > 0) {
  console.error("\nProjet incomplet : certains fichiers obligatoires manquent.\n");
  for (const file of missingFiles) console.error(`- ${file}`);
  console.error(
    "\nRecopie le projet complet depuis la machine principale, surtout le dossier src.",
  );
  process.exit(1);
}

console.log("Verification du projet OK.");
