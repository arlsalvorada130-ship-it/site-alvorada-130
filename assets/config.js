// Ligação do site com o banco (Supabase).
// A "anon key" é pública por natureza: sem login ela não abre nada, porque
// as regras de acesso ficam no servidor (supabase/01-estrutura.sql).
// Enquanto estiver em branco, a Área dos Irmãos mostra "em construção".
window.ALVORADA_CONFIG = {
  supabaseUrl: "https://kkoccdwrxngiywdhhzsw.supabase.co",
  supabaseAnonKey: "sb_publishable_sLUtTV4dl7ghWT5efIz6FQ_V1eRHjQ2"
};
