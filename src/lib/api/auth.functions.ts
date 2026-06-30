import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getCurrentUser, signIn, signOut } from "@/lib/server/auth.server";
import { createManagedUser } from "@/lib/server/db.server";
export const loginUser = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      email: z.string().email(),
      password: z.string().min(1),
    }),
  )
  .handler(async ({ data }) => signIn(data.email, data.password));
export const registerClientUser = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      name: z.string().trim().min(2, "Le nom est obligatoire."),
      email: z.string().trim().email("Email invalide."),
      phone: z.string().trim().min(1, "Le telephone est obligatoire."),
      address: z.string().trim().min(1, "L'adresse est obligatoire."),
      city: z.string().trim().min(1, "La ville est obligatoire."),
      password: z.string().min(1, "Le mot de passe est obligatoire."),
    }),
  )
  .handler(async ({ data }) => {
    try {
      createManagedUser({ role: "client", ...data });
      return signIn(data.email, data.password);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes("UNIQUE constraint failed: users.email")
      ) {
        throw new Error("Cet email est deja utilise.");
      }
      throw error instanceof Error ? error : new Error("Inscription impossible.");
    }
  });
export const getSessionUser = createServerFn({ method: "GET" }).handler(async () =>
  getCurrentUser(),
);
export const logoutUser = createServerFn({ method: "POST" }).handler(async () => {
  signOut();
  return { ok: true };
});
