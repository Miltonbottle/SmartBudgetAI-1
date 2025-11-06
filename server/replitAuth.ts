import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";
import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

// ----------------------------------------------------------------------------
// 🌍 Detect Environment
// ----------------------------------------------------------------------------
const isLocalDev =
  process.env.NODE_ENV === "development" || process.env.LOCAL_DEV === "true";

// ----------------------------------------------------------------------------
// 🧩 Shared Helpers
// ----------------------------------------------------------------------------
function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(claims: any) {
  await storage.upsertUser({
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
  });
}

function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week

  if (process.env.DATABASE_URL) {
    try {
      const pgStoreFactory = connectPg(session);
      const sessionStore = new pgStoreFactory({
        conString: process.env.DATABASE_URL,
        createTableIfMissing: false,
        ttl: sessionTtl,
        tableName: "sessions",
      });

      // attach error handler to avoid uncaught exceptions bubbling up
      try {
        (sessionStore as any).on?.("error", (err: any) =>
          console.error("Postgres session store error:", err)
        );
      } catch (_e) {
        // ignore
      }

      return session({
        secret: process.env.SESSION_SECRET || "localdevsecret",
        store: sessionStore,
        resave: false,
        saveUninitialized: false,
        cookie: {
          httpOnly: true,
          secure: !isLocalDev,
          maxAge: sessionTtl,
        },
      });
    } catch (err) {
      console.warn(
        "Failed to initialize Postgres session store in replitAuth.getSession — falling back to in-memory store",
        err
      );
      // fall through to in-memory return
    }
  } else {
    console.warn(
      "DATABASE_URL not set — replitAuth will use in-memory session store (dev)"
    );
  }

  // Fallback in-memory session (acceptable for local dev only)
  return session({
    secret: process.env.SESSION_SECRET || "localdevsecret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: !isLocalDev,
      maxAge: sessionTtl,
    },
  });
}

const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

// ----------------------------------------------------------------------------
// 🧠 Define Placeholders (we’ll fill them conditionally)
// ----------------------------------------------------------------------------
let setupAuth: (app: Express) => Promise<void>;
let isAuthenticated: RequestHandler;

// ----------------------------------------------------------------------------
// 🧩 Local Development Mode
// ----------------------------------------------------------------------------
if (isLocalDev) {
  console.log("⚙️  Skipping Replit authentication (local mode)");

  setupAuth = async function (app: Express) {
    // Session and Passport are initialized centrally in `server/index.ts`.
    // Avoid re-registering session/passport middleware here to prevent
    // duplicate middleware instances that can break session persistence.

    // Fake login route - for local dev we set a simple session.user so the
    // rest of the app (which expects req.user.claims.sub) can work. We also
    // call passport's req.login when available so either flow will work.
    app.get("/api/login", (req, res) => {
      // Debug log: show session before login
      try {
        console.log("/api/login called (local). session before:", req.session);
      } catch (e) {
        console.error("Error logging session before login:", e);
      }

      // Set a minimal session-based user used by the simple dev flow
      const localUser = { name: "Local Dev User", email: "local@dev.test" };
      if (req.session) {
        (req.session as any).user = localUser;

        // ensure the session is saved before redirecting/responding to avoid races
        req.session.save((err: any) => {
          if (err) {
            console.error("session save error (local /api/login):", err);
            return res.status(500).json({ message: "Session save error" });
          }

          // Debug log: show session after save
          try {
            console.log("/api/login called (local). session after save:", req.session);
          } catch (e) {
            console.error("Error logging session after save:", e);
          }

          // If Passport's req.login is available, call it as well so middleware
          // that relies on Passport behaves correctly, then redirect.
          try {
            if (typeof (req as any).login === "function") {
              (req as any).login(localUser, (loginErr: any) => {
                if (loginErr) {
                  console.error("req.login error (local /api/login):", loginErr);
                  // respond with JSON so the client can handle it
                  return res.json(localUser);
                }
                return res.redirect("/");
              });
              return;
            }
          } catch (err) {
            console.error("Error during req.login in local /api/login:", err);
          }

          // No passport login available — redirect back to the app root (or return JSON)
          return res.redirect("/");
        });

        return;
      }

      // If no session (very unlikely), just redirect
      return res.redirect("/");
    });

    // Fake logout route
    app.get("/api/logout", (req, res) => {
      try {
        console.log("/api/logout called (local). session before:", req.session);
        if (req.session) {
          delete (req.session as any).user;
          req.session.save((err: any) => {
            if (err) {
              console.error("session save error (local /api/logout):", err);
            }
            console.log("/api/logout called (local). session after:", req.session);
            if (typeof (req as any).logout === "function") {
              (req as any).logout(() => res.redirect("/"));
              return;
            }
            return res.redirect("/");
          });
          return;
        }
        if (typeof (req as any).logout === "function") {
          (req as any).logout(() => res.redirect("/"));
          return;
        }
      } catch (err) {
        console.error("Error during local /api/logout:", err);
      }
      return res.redirect("/");
    });

    console.log("✅ Local Auth setup loaded.");
  };

  isAuthenticated = (req, res, next) => {
    // Accept either a Passport-authenticated request or the simple
    // session-based local-login used by the dev server.
    try {
      if (typeof (req as any).isAuthenticated === "function" && (req as any).isAuthenticated()) {
        return next();
      }

      // Some local helper routes (in `server/index.ts`) set `req.session.user`
      // directly instead of going through Passport. If that's present, synthesize
      // a minimal `req.user.claims` object so the rest of the app (which expects
      // OpenID-style `req.user.claims.sub`) continues to work in dev.
      if (req.session && (req.session as any).user) {
        const su = (req.session as any).user;
        // Attach a minimal user object expected by registerRoutes
        (req as any).user = {
          claims: {
            // use email as a stable local identifier
            sub: su.email || su.id || "local-dev-user",
            email: su.email,
            name: su.name,
          },
        };
        return next();
      }

      return res.status(401).json({ message: "Unauthorized (local mode)" });
    } catch (err) {
      console.error("Error in isAuthenticated (local mode):", err);
      return res.status(401).json({ message: "Unauthorized (local mode)" });
    }
  };
}

// ----------------------------------------------------------------------------
// 🧩 Replit Auth Mode (Production)
// ----------------------------------------------------------------------------
else {
  if (!process.env.REPLIT_DOMAINS) {
    throw new Error("Environment variable REPLIT_DOMAINS not provided");
  }

  setupAuth = async function (app: Express) {
    app.set("trust proxy", 1);
    app.use(getSession());
    app.use(passport.initialize());
    app.use(passport.session());

    const config = await getOidcConfig();

    const verify: VerifyFunction = async (
      tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
      verified: passport.AuthenticateCallback
    ) => {
      const user = {};
      updateUserSession(user, tokens);
      await upsertUser(tokens.claims());
      verified(null, user);
    };

    // Split configured domains, trim whitespace and skip empty entries.
    // This prevents accidental empty strings from breaking strategy registration
    // when REPLIT_DOMAINS contains trailing commas or spaces.
    for (const rawDomain of (process.env.REPLIT_DOMAINS || "").split(",")) {
      const domain = rawDomain.trim();
      if (!domain) {
        console.warn("Skipping empty domain entry in REPLIT_DOMAINS");
        continue;
      }

      try {
        const strategy = new Strategy(
          {
            name: `replitauth:${domain}`,
            config,
            scope: "openid email profile offline_access",
            callbackURL: `https://${domain}/api/callback`,
          },
          verify
        );
        passport.use(strategy);
        console.log(`✅ Registered Replit auth strategy for domain: ${domain}`);
      } catch (err) {
        console.error(
          `Failed to register Replit auth strategy for domain ${domain}:`,
          err
        );
      }
    }

    passport.serializeUser((user: any, cb) => {
      try {
        const id = user?.claims?.sub ?? user?.id ?? user?.email ?? user;
        return cb(null, id);
      } catch (err) {
        return cb(err as any);
      }
    });

    passport.deserializeUser(async (id: any, cb) => {
      try {
        if (typeof id === "string") {
          // attempt to fetch from storage if available
          if (storage && typeof (storage as any).getUserById === "function") {
            try {
              const stored = await (storage as any).getUserById(id);
              if (stored) {
                return cb(null, {
                  claims: { sub: stored.id, email: stored.email, first_name: stored.firstName, last_name: stored.lastName, profile_image_url: stored.profileImageUrl },
                });
              }
            } catch {
              // ignore and fall back
            }
          }
          return cb(null, { claims: { sub: id } });
        }
        return cb(null, id);
      } catch (err) {
        return cb(err as any);
      }
    });

    app.get("/api/login", (req, res, next) => {
      passport.authenticate(`replitauth:${req.hostname}`, {
        prompt: "login consent",
        scope: ["openid", "email", "profile", "offline_access"],
      })(req, res, next);
    });

    app.get("/api/callback", (req, res, next) => {
      passport.authenticate(`replitauth:${req.hostname}`, {
        successReturnToOrRedirect: "/",
        failureRedirect: "/api/login",
      })(req, res, next);
    });

    app.get("/api/logout", (req, res) => {
      req.logout(() => {
        res.redirect(
          client.buildEndSessionUrl(config, {
            client_id: process.env.REPL_ID!,
            post_logout_redirect_uri: `${req.protocol}://${req.hostname}`,
          }).href
        );
      });
    });
  };

  isAuthenticated = async function (req, res, next) {
    const user = req.user as any;

    if (!req.isAuthenticated() || !user.expires_at) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const now = Math.floor(Date.now() / 1000);
    if (now <= user.expires_at) return next();

    const refreshToken = user.refresh_token;
    if (!refreshToken) return res.status(401).json({ message: "Unauthorized" });

    try {
      const config = await getOidcConfig();
      const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
      updateUserSession(user, tokenResponse);
      return next();
    } catch {
      return res.status(401).json({ message: "Unauthorized" });
    }
  };
}

// ----------------------------------------------------------------------------
// ✅ Export for use in index.ts
// ----------------------------------------------------------------------------
export { setupAuth, isAuthenticated };
