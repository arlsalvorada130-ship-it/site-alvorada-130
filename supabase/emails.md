# E-mails do login (Supabase → Authentication → Emails → Templates)

Envio pelo Gmail da Loja (SMTP), configurado em 28/12/2026.
`{{ .ConfirmationURL }}` é o link que o Supabase troca sozinho: não mexer.

## Invite user (convite)

**Subject:** Convite para a Área dos Irmãos da Loja Alvorada nº 130

```html
<div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1a1c20; line-height: 1.6;">
  <h2 style="color: #101820; margin-bottom: 4px;">Área dos Irmãos</h2>
  <p style="color: #8c6a08; margin-top: 0;">A∴R∴L∴S∴ Alvorada nº 130 · Or∴ de Florianópolis</p>
  <p>Prezado Irmão,</p>
  <p>Você foi convidado para a Área dos Irmãos do site da Loja. Clique no botão abaixo para criar a sua senha.</p>
  <p style="margin: 28px 0;">
    <a href="{{ .ConfirmationURL }}" style="background: #101820; color: #ffffff; padding: 12px 22px; border-radius: 8px; text-decoration: none; font-weight: bold;">Criar minha senha</a>
  </p>
  <p style="font-size: 14px; color: #5a5d63;">O link tem prazo de validade e só funciona uma vez. Se ele expirar, use "Esqueci minha senha" na página de entrada ou peça um novo convite ao Secretário.</p>
  <p style="font-size: 14px; color: #5a5d63;">Se você não esperava este e-mail, pode ignorá-lo.</p>
  <p>T∴F∴A∴,<br>Secretaria da Loja Alvorada nº 130</p>
</div>
```

## Reset password (esqueci minha senha)

**Subject:** Nova senha da Área dos Irmãos da Loja Alvorada nº 130

```html
<div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1a1c20; line-height: 1.6;">
  <h2 style="color: #101820; margin-bottom: 4px;">Área dos Irmãos</h2>
  <p style="color: #8c6a08; margin-top: 0;">A∴R∴L∴S∴ Alvorada nº 130 · Or∴ de Florianópolis</p>
  <p>Prezado Irmão,</p>
  <p>Recebemos um pedido para criar uma senha nova para a sua conta. Clique no botão abaixo para escolher a senha.</p>
  <p style="margin: 28px 0;">
    <a href="{{ .ConfirmationURL }}" style="background: #101820; color: #ffffff; padding: 12px 22px; border-radius: 8px; text-decoration: none; font-weight: bold;">Criar senha nova</a>
  </p>
  <p style="font-size: 14px; color: #5a5d63;">O link tem prazo de validade e só funciona uma vez. Se você não pediu uma senha nova, ignore este e-mail: a sua senha atual continua valendo.</p>
  <p>T∴F∴A∴,<br>Secretaria da Loja Alvorada nº 130</p>
</div>
```
