require("dotenv").config();

const express = require("express");
const path = require("path");
const session = require("express-session");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");
const cookieParser = require("cookie-parser");

// Routers
const rutasUsuarios = require("./routers/usuarioRouter");
const rutasConversaciones = require("./routers/conversacionRouter");
const chatRouter = require("./routers/chat.router");
const vehicleRouter = require("./routers/vehicle.router");

const app = express();
const PORT = process.env.PORT || 3001;


// Middlewares básicos

app.use(express.json({ limit: "300kb" }));
app.use(cookieParser());


// Sesión con express-session

app.use(
  session({
    secret: process.env.SESSION_SECRET || "perumotor-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false,
      maxAge: 24 * 60 * 60 * 1000
    }
  })
);


// Sesión por cookie (sid)

app.use((req, res, next) => {
  let sid = req.cookies.sid;
  if (!sid) {
    sid = crypto.randomUUID();
    res.cookie("sid", sid, { httpOnly: true, sameSite: "lax" });
  }
  req.sid = sid;
  next();
});


// Protección de páginas HTML

app.use("/html/:pagina", (req, res, next) => {
  const pagina = req.params.pagina;
  const paginasPublicas = ["login.html", "index.html"];

  if (!paginasPublicas.includes(pagina) && !req.session.user) {
    return res.redirect("/html/login.html");
  }

  if (
    pagina === "usuario.html" &&
    req.session.user &&
    req.session.user.rol !== "admin"
  ) {
    return res.status(403).send(`
      <html>
        <body style="font-family: Arial; text-align: center; padding: 50px;">
          <h1>🚫 Acceso Denegado</h1>
          <p>No tienes permisos para acceder a esta página.</p>
          <a href="/html/panel.html">Volver al Panel</a>
        </body>
      </html>
    `);
  }

  next();
});


app.use(
  "/api",
  rateLimit({
    windowMs: 60_000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false
  })
);


// Rutas API
app.use("/api", require("./routers/dashboardRoutes"));
app.use("/api", rutasUsuarios);
app.use("/api", rutasConversaciones);
app.use("/api/chat", chatRouter);
app.use("/api/vehicle", vehicleRouter);

// Archivos estáticos

const viewsDir = path.join(__dirname, "views");
app.use(express.static(viewsDir));
app.use("/css", express.static(path.join(viewsDir, "css")));
app.use("/js", express.static(path.join(viewsDir, "js")));
app.use("/", express.static(path.join(viewsDir, "html")));

// Ruta raíz
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "views/html/index.html"));
});

// Servidor

app.listen(PORT, () => {
  console.log(`✅ Servidor listo en http://localhost:${PORT}`);
});

module.exports = app;
