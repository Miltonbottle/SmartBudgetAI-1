import 'dotenv/config';
import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import cors from "cors";
import passport from "passport";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
declare module 'express-session' {
  interface SessionData {
    user?: {
      name: string;
      email: string;
    };
  }
}


const app = express();
// Enable CORS for frontend
app.use(
  cors({
    origin: "http://localhost:5173", // frontend URL
    credentials: true, // allow cookies
  })
);


// Configure session
app.use(
  session({
    secret: process.env.SESSION_SECRET || "localdevsecret",
    resave: false,
    saveUninitialized: false,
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
  req.session.user = { name: 'Local Tester', email: 'local@test.dev' };

  // ensure session is saved before responding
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

  res.json({ message: 'Logged in locally', user: req.session?.user });
});

app.get('/api/auth/user', (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ message: 'Unauthorized (local mode)' });
  }
  res.json(req.session.user);
});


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
  log(`✅ Server running at http://${host}:${port}`);
});

})();
