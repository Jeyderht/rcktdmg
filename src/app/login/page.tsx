"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from "lucide-react";
import Isotipo from "@/components/layout/Isotipo";
import { conDestino, destinoDeBusqueda } from "@/lib/redireccion";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [verPassword, setVerPassword] = useState(false);

  /*
    Página a la que volver (?redirect=), ya validada. Se lee al
    montar y no en el render: la página es estática y no conoce la
    URL en el servidor. Sirve para que la pestaña «Crear cuenta»
    también la conserve.
  */
  const [destino, setDestino] = useState<string | null>(null);

  useEffect(() => {
    setDestino(destinoDeBusqueda(window.location.search));
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "No se pudo iniciar sesión.");
        return;
      }

      const role = data?.user?.role;

      // El administrador entra siempre directo a su panel.
      if (role === "ADMIN") {
        window.location.href = "/admin";
        return;
      }

      // Vuelve a la página de la que llegó, si es una ruta interna
      // válida (src/lib/redireccion.ts: nada de //, /, esquemas…).
      const vuelta = destinoDeBusqueda(window.location.search);

      // El creador nunca vuelve a «Mi cuenta»: su inicio es el panel.
      const aMiCuenta = /^\/mi-cuenta\/?(\?|#|$)/.test(vuelta ?? "");

      if (vuelta && !(role === "CREATOR" && aMiCuenta)) {
        window.location.href = vuelta;
        return;
      }

      window.location.href =
        role === "CREATOR" ? "/creadores/panel" : "/mi-cuenta";
    } catch (error) {
      console.error("ERROR LOGIN:", error);
      setError("No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="rk-auth">
      <div className="rk-auth-inner">
        <Link href="/" className="rk-auth-back">
          <ArrowLeft aria-hidden />
          Volver al inicio
        </Link>

        <div className="rk-auth-brand rk-enter">
          <span className="rk-auth-logo">
            <Isotipo className="h-[38px] w-[38px]" />
          </span>

          {/* h1 para lectores de pantalla: el nombre no se ve. */}
          <h1 className="sr-only">RcktX</h1>

          <p className="rk-auth-tagline">
            Recursos creativos para profesionales
          </p>
        </div>

        <div className="rk-auth-card rk-panel-surface rk-enter rk-enter-1">
          <nav className="rk-tabs rk-tabs-track" aria-label="Acceso">
            <Link href="/login" className="rk-tab" aria-current="page">
              Iniciar sesión
            </Link>

            <Link href={conDestino("/registro", destino)} className="rk-tab">
              Crear cuenta
            </Link>
          </nav>

          <div>
            <h2 className="rk-auth-title">Bienvenido de nuevo</h2>
            <p className="rk-auth-sub">Accede a tu cuenta de RcktX.</p>
          </div>

          <form onSubmit={handleSubmit} className="rk-auth-form">
            <div className="rk-field">
              <label htmlFor="email" className="rk-label">
                Correo electrónico
              </label>

              <div className="rk-input-group">
                <Mail aria-hidden className="rk-input-icon" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  autoComplete="email"
                  required
                  className="rk-input"
                />
              </div>
            </div>

            <div className="rk-field">
              <label htmlFor="password" className="rk-label">
                Contraseña
              </label>

              <div className="rk-input-group">
                <Lock aria-hidden className="rk-input-icon" />
                <input
                  id="password"
                  type={verPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tu contraseña"
                  autoComplete="current-password"
                  required
                  className="rk-input"
                />

                <button
                  type="button"
                  onClick={() => setVerPassword((v) => !v)}
                  aria-label={verPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  aria-pressed={verPassword}
                  className="rk-input-suffix"
                >
                  {verPassword ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="rk-upload-error animate-scale-in" style={{ margin: 0 }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="rk-btn rk-btn-primary rk-btn-large"
            >
              {loading ? "Iniciando sesión..." : "Iniciar sesión"}
            </button>
          </form>
        </div>

        <p className="rk-auth-foot">© RcktX</p>
      </div>
    </main>
  );
}
