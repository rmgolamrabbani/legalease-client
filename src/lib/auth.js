import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins/jwt";

const client = new MongoClient(process.env.MONGODB_URI);
const db = client.db(process.env.AUTH_BD_NAME || "legal_ease_auth");

// Signup e shudhu ei duto role select kora jabe — "admin" kokhono na
const SELF_SELECTABLE_ROLES = ["user", "lawyer"];

export const auth = betterAuth({
  emailAndPassword: {
    enabled: true,
  },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    },
  },

  database: mongodbAdapter(db, {
    client
  }),

  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "user",
        input: true, // signup form theke ashe, kintu niche hook e validate hoy
      },
    },
  },

  databaseHooks: {
    user: {
      create: {
        // Keu API te role: "admin" pathaleo "user" hoye jabe
        before: async (user) => ({
          data: {
            ...user,
            role: SELF_SELECTABLE_ROLES.includes(user.role) ? user.role : "user",
          },
        }),
      },
      update: {
        // /update-user diye keu nijer role change korte parbe na.
        // Admin role change Express server diye sorasori DB te kore.
        before: async (data) => {
          if (data && "role" in data) {
            const { role, ...rest } = data;
            return { data: rest };
          }
        },
      },
    },
  },

  session: {
    cookieCache: {
      enabled: true,
      strategy: "jwt",
      // Choto rakha hoyeche jate admin role change korle UI te taratari dekhay
      maxAge: 60 * 5,
    }
  },
  plugins: [
    jwt()
  ],

});
