import { DefaultSession } from "next-auth";
import { DefaultSession as CoreDefaultSession } from "@auth/core/types";

declare module "next-auth" {
  interface User {
    id?: string;
    emailVerified?: Date | null;
  }

  interface Session {
    user: {
      id?: string;
      emailVerified?: Date | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    emailVerified?: Date | null;
  }
}

declare module "@auth/core/types" {
  interface User {
    id?: string;
    emailVerified?: Date | null;
  }

  interface Session {
    user: {
      id?: string;
      emailVerified?: Date | null;
    } & CoreDefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    userId?: string;
    emailVerified?: Date | null;
  }
}

declare module "@auth/core" {
  interface User {
    id?: string;
    emailVerified?: Date | null;
  }

  interface Session {
    user: {
      id?: string;
      emailVerified?: Date | null;
    } & CoreDefaultSession["user"];
  }
}
