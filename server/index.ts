import 'dotenv/config';
import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import cors from "cors";
import passport from "passport";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import os from "os";
import connectPg from "connect-pg-simple";


declare module 'express-session' {
  interface SessionData {
    user?: {
      name: string;
      email: string;
    };
  }
}


const app = express();

// --- session store setup: try Postgres store, otherwise use default MemoryStore ---
let sessionStore: session.Store | undefined;
if (process.env.DATABASE_URL) {
  try {
    const PgStore = connectPg(session);
    sessionStore = new PgStore({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: false,
      tableName: "sessions",
    });
    // attach error handler if the store supports events to avoid uncaught errors
    try {
      // some stores emit 'error'
      (sessionStore as any).on?.("error", (err: any) =>
        console.error("Session store error:", err),
      );
    } catch (_e) {
      // ignore
    }
    console.log("Using Postgres session store for express-session");
  } catch (err) {
    console.warn("Failed to initialize Postgres session store — falling back to in-memory store", err);
    sessionStore = undefined;
  }
} else {
  console.warn("DATABASE_URL not set — using in-memory session store (development).");
}

// Enable CORS for frontend
const allowedOrigins = new Set([
  process.env.CLIENT_URL,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5000",
  "http://127.0.0.1:5000",
].filter(Boolean) as string[]);

app.use(
  cors({
    origin: (origin, cb) => {
      // allow no-origin (curl, server-side) and allowedOrigins
      if (!origin || allowedOrigins.has(origin)) return cb(null, true);
      return cb(new Error("CORS origin not allowed"));
    },
    credentials: true, // allow cookies
  })
);


// Configure session (use sessionStore only if defined)
app.use(
  session({
    secret: process.env.SESSION_SECRET || "localdevsecret",
    resave: false,
    saveUninitialized: false,
    store: sessionStore, // undefined => default MemoryStore (dev)
    cookie: {
      httpOnly: true,
      secure: false, // ✅ false for localhost, true only in production
        // Use "lax" for local development so modern browsers will accept
        // the cookie. Browsers require Secure when SameSite is "none",
        // which causes cookies to be rejected on localhost when served
        // without TLS. In production this should be "none" with secure=true
        // to allow cross-site cookies.
        sameSite: "lax",
    },
  })
);


// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// --- SAFE serialize/deserialize to avoid storing circular/large objects in session ---
passport.serializeUser((user: any, cb) => {
	// store a small identifier only (prefer OIDC sub, then id or email)
	try {
		const id = user?.claims?.sub ?? user?.id ?? user?.email ?? user;
		return cb(null, id);
	} catch (err) {
		return cb(err as any);
	}
});

passport.deserializeUser(async (id: any, cb) => {
	try {
		// If storage helper exists, try to fetch user profile by id
		if (typeof id === "string" && (global as any).storage?.getUserById) {
			try {
				const stored = await (global as any).storage.getUserById(id);
				if (stored) {
					// return a minimal user shape that downstream code expects
					return cb(null, {
						claims: { sub: stored.id, email: stored.email, first_name: stored.firstName, last_name: stored.lastName, profile_image_url: stored.profileImageUrl },
					});
				}
			} catch {
				// ignore and fall back to minimal object
			}
		}

		// fallback: return a minimal claims object with sub set
		if (typeof id === "string") {
			return cb(null, { claims: { sub: id } });
		}
		return cb(null, id);
	} catch (err) {
		return cb(err as any);
	}
});


declare module 'http' {
  interface IncomingMessage {
    rawBody: unknown
  }
}
app.use(express.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});
app.post('/api/login', (req, res) => {
  const localUser = { name: 'Local Tester', email: 'local@test.dev' };
  // keep session-based user for non-passport flows
  if (req.session) (req.session as any).user = localUser;

  // If Passport's req.login is available, call it so passport-based checks pass
  if (typeof (req as any).login === "function") {
    (req as any).login(
      // supply a user shape passport.serializeUser expects
      { claims: { sub: localUser.email, email: localUser.email, name: localUser.name } },
      (loginErr: any) => {
        if (loginErr) {
          console.error("req.login error (POST /api/login):", loginErr);
        }
        // ensure session is saved before responding
        if (req.session) {
          req.session.save((err: any) => {
            if (err) {
              console.error('session save error (POST /api/login):', err);
              return res.status(500).json({ message: 'Session save error' });
            }
            return res.json({ message: 'Logged in locally', user: (req.session as any).user });
          });
          return;
        }
        return res.json({ message: 'Logged in locally', user: localUser });
      },
    );
    return;
  }

  // No passport - just save session and respond
  if (req.session) {
    req.session.save((err: any) => {
      if (err) {
        console.error('session save error (POST /api/login):', err);
        return res.status(500).json({ message: 'Session save error' });
      }
      return res.json({ message: 'Logged in locally', user: req.session!.user });
    });
    return;
  }

  res.json({ message: 'Logged in locally', user: (req.session as any)?.user || localUser });
});

// Add GET /api/login to support landing button navigation (uses GET)
app.get('/api/login', (req, res) => {
  try {
    const localUser = { name: 'Local Dev User', email: 'local@dev.test' };
    if (req.session) (req.session as any).user = localUser;

    if (typeof (req as any).login === "function") {
      (req as any).login(
        { claims: { sub: localUser.email, email: localUser.email, name: localUser.name } },
        (loginErr: any) => {
          if (loginErr) {
            console.error("req.login error (GET /api/login):", loginErr);
          }
          req.session?.save((err: any) => {
            if (err) {
              console.error('session save error (GET /api/login):', err);
              return res.status(500).json({ message: 'Session save error' });
            }
            // If browser navigation, redirect to root, else respond with JSON
            if (req.headers.accept && req.headers.accept.includes("text/html")) {
              return res.redirect("/");
            }
            return res.json({ message: 'Logged in locally', user: (req.session as any).user });
          });
        },
      );
      return;
    }

    // No passport: save session then redirect/respond
    req.session?.save((err: any) => {
      if (err) {
        console.error('session save error (GET /api/login):', err);
        return res.status(500).json({ message: 'Session save error' });
      }
      if (req.headers.accept && req.headers.accept.includes("text/html")) {
        return res.redirect("/");
      }
      return res.json({ message: 'Logged in locally', user: (req.session as any).user });
    });
  } catch (err) {
    console.error('Error in GET /api/login (local):', err);
    return res.redirect("/");
  }
});

// Normalize auth user endpoint to return passport user or session.user
app.get('/api/auth/user', (req, res) => {
  try {
    const passportUser = (req as any).user;
    const sessionUser = (req.session as any)?.user;

    if (passportUser && passportUser.claims) {
      return res.json({
        id: passportUser.claims.sub,
        email: passportUser.claims.email,
        firstName: passportUser.claims.first_name || passportUser.claims.name,
        lastName: passportUser.claims.last_name,
        profileImageUrl: passportUser.claims.profile_image_url,
      });
    }

    if (sessionUser) {
      return res.json(sessionUser);
    }

    return res.status(401).json({ message: 'Unauthorized (local mode)' });
  } catch (err) {
    console.error("Error in /api/auth/user:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

// Add helper to get a LAN IPv4 address (non-internal)
function getLocalIPv4(): string | null {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    const iface = nets[name];
    if (!iface) continue;
    for (const net of iface) {
      if (net.family === "IPv4" && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.

  const port = parseInt(process.env.PORT || '5000', 10);
const host = process.env.HOST || "0.0.0.0"; // listen on all interfaces for dev

server.listen(port, host, () => {
  // If bound to all interfaces, show friendly addresses the user can actually open
  if (host === "0.0.0.0" || host === "::") {
    const lanIp = getLocalIPv4();
    log(`✅ Server listening on all interfaces (bound to ${host}:${port}).`);
    log(`→ Local:   http://127.0.0.1:${port}`);
    if (lanIp) {
      log(`→ On LAN:  http://${lanIp}:${port}`);
    } else {
      log(`→ On LAN:  (no non-internal IPv4 found)`);
    }
  } else {
    log(`✅ Server running at http://${host}:${port}`);
  }
});

})();
