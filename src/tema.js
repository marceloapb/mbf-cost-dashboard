// Tema claro, escuro ou do sistema, compartilhado por todas as páginas do painel.
// A escolha fica no navegador; o app Android usa estas mesmas páginas.
const TEMA_HEAD = `<style>
    :root[data-tema="claro"] { --bg:#f6f7f9; --card:#ffffff; --line:#e2e5ea; --txt:#1c2030; --mut:#5b6275; --ok:#0f7a4d; --acc:#1d5fd1; color-scheme: light; }
    :root[data-tema="claro"] input, :root[data-tema="claro"] select, :root[data-tema="claro"] textarea, :root[data-tema="claro"] .secret { background:#fff !important; }
    :root[data-tema="claro"] .acc-row:hover, :root[data-tema="claro"] .svc-row:hover, :root[data-tema="claro"] .u-informativo { background:#eef1f6; }
    :root[data-tema="claro"] .err, :root[data-tema="claro"] .logerr, :root[data-tema="claro"] .u-alta { background:#fdecec; border-color:#f3b9b9; color:#9b1c1c; }
    :root[data-tema="claro"] .boxlist .berr { color:#9b1c1c; }
    :root[data-tema="claro"] .ok { background:#e6f6ee; border-color:#a9dcc2; color:#0b5c3a; }
    :root[data-tema="claro"] .u-media { background:#fdf3e1; border-color:#ecd29c; color:#7a4a00; }
    :root[data-tema="claro"] .u-baixa { background:#e8f0fd; border-color:#b7cdf3; color:#15468f; }
    #temaSel { position:fixed; right:10px; bottom:10px; width:auto; padding:6px 8px; margin:0; font-size:12px; z-index:40;
               background:var(--card); color:var(--txt); border:1px solid var(--line); border-radius:8px; }
  </style>
  <script>
    (function () {
      var opcoes = [['sistema', 'Tema: sistema'], ['claro', 'Tema: claro'], ['escuro', 'Tema: escuro']];
      var escuroDoSistema = window.matchMedia('(prefers-color-scheme: dark)');
      var escolha = 'sistema';
      try { escolha = localStorage.getItem('mbf_tema') || 'sistema'; } catch (e) {}
      function aplicar() {
        var tema = escolha === 'sistema' ? (escuroDoSistema.matches ? 'escuro' : 'claro') : escolha;
        document.documentElement.setAttribute('data-tema', tema);
      }
      aplicar();
      escuroDoSistema.addEventListener('change', aplicar);
      document.addEventListener('DOMContentLoaded', function () {
        var sel = document.createElement('select');
        sel.id = 'temaSel';
        sel.setAttribute('aria-label', 'Tema');
        opcoes.forEach(function (o) { sel.add(new Option(o[1], o[0], false, o[0] === escolha)); });
        sel.addEventListener('change', function () {
          escolha = sel.value;
          try { localStorage.setItem('mbf_tema', escolha); } catch (e) {}
          aplicar();
        });
        document.body.appendChild(sel);
      });
    })();
  </script>`;

module.exports = { TEMA_HEAD };
