function getFactilizaToken() {
  const token = process.env.FACTILIZA_TOKEN;
  if (!token) throw new Error("Falta FACTILIZA_TOKEN.");
  return token;
}

module.exports = { getFactilizaToken };
