import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { NextRequest } from 'next/server';
import { headers } from "next/headers"
import { db } from "@/db";
import { user } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateUserId } from "./id-generator";
 
export const auth = betterAuth({
	database: drizzleAdapter(db, {
		provider: "sqlite",
	}),
	emailAndPassword: {    
		enabled: true,
		requireEmailVerification: false,
		async sendVerificationEmail(user, url, token) {
			return;
		},
	},
	trustedOrigins: [
		"http://localhost:3000",
		"https://*.orchids.page",
	],
	plugins: [bearer()],
	hooks: {
		user: {
			create: {
				before: async (user) => {
					// Generate custom 10-character user ID if we have the required data
					// Note: phone and dateOfBirth are added via profile update after signup
					// So this hook will use a temporary ID, then we'll update it after profile completion
					return user;
				},
			},
		},
	},
});

// Session validation helper
export async function getCurrentUser(request: NextRequest) {
  // Extract bearer token from Authorization header
  const authHeader = request.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') 
    ? authHeader.substring(7) 
    : null;

  // Get session - use bearer token if available, otherwise fall back to cookies
  const session = bearerToken 
    ? await auth.api.getSession({ headers: { authorization: `Bearer ${bearerToken}` } })
    : await auth.api.getSession({ headers: await headers() });
  
  if (!session?.user) {
    return null;
  }
  
  // Fetch full user data from database to include custom fields like isAdmin
  const dbUser = await db
    .select()
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);
  
  if (dbUser.length === 0) {
    return null;
  }
  
  // Return user with isAdmin field
  return {
    ...session.user,
    isAdmin: dbUser[0].isAdmin || false,
  };
}