import assert from "node:assert/strict"
import { test } from "node:test"
import { authFailure } from "../lib/auth-errors.ts"
import { t } from "./translate.ts"

// Simula el error de Supabase y devuelve lo que ve el usuario y lo que queda en el log del servidor
function run(code: string | undefined, message = "raw supabase message") {
  const logged: unknown[][] = []
  const result = authFailure({ code, message }, (...args) => logged.push(args))
  return { shown: t(result.error), result, logged }
}

test("E3: invalid credentials shows the fixed message and logs the raw one only on the server", () => {
  const { shown, result, logged } = run("invalid_credentials", "Invalid login credentials")
  assert.equal(shown, "El email o la contraseña no son correctos.")
  assert.ok(!JSON.stringify(result).includes("Invalid login credentials"))
  assert.equal(logged.length, 1)
  assert.ok(logged[0].includes("Invalid login credentials"))
})

test("E4: an existing email shows that the account already exists", () => {
  for (const code of ["user_already_exists", "email_exists"]) {
    assert.equal(run(code).shown, "Ya existe una cuenta con ese email.")
  }
})

test("E5: a weak password asks for a safer one", () => {
  assert.equal(run("weak_password").shown, "Elegí una contraseña más segura.")
})

test("E6: an unconfirmed email asks to check the inbox", () => {
  assert.equal(run("email_not_confirmed").shown, "Todavía no confirmaste tu email. Revisá tu bandeja de entrada.")
})

test("E7: a rate limit asks to wait", () => {
  for (const code of ["over_request_rate_limit", "over_email_send_rate_limit"]) {
    assert.equal(run(code).shown, "Hiciste demasiados intentos. Esperá unos minutos y probá de nuevo.")
  }
})

test("edge: an invalid email keeps the message registration already showed", () => {
  assert.equal(run("email_address_invalid").shown, "El email ingresado no es válido.")
})

test("E8: any other error shows the generic message and never the raw one", () => {
  for (const code of [undefined, "unexpected_failure", "signup_disabled"]) {
    const { shown, result, logged } = run(code)
    assert.equal(shown, "No pudimos completar la operación. Probá de nuevo.")
    assert.ok(!JSON.stringify(result).includes("raw supabase message"))
    assert.ok(logged[0].includes("raw supabase message"))
  }
})
