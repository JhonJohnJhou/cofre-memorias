# Love Timeline

Aplicacao web privativa com linha do tempo gamificada:

- Frontend moderno, romantico e aconchegante com cards bloqueados.
- Modal com pergunta secreta para desbloquear memorias.
- Flip 3D no card revelando imagem + texto romantico.
- Galeria automatica com fotos em `public/media/fotos`.
- Hero e secao cinema usando videos em `public/media/videos`.
- Backend Node.js com API REST para validar respostas e servir experiencia visual.

## Rodar localmente

1. `npm start`
2. Abrir `http://localhost:3000`

## Endpoints

- `GET /api/health`
- `GET /api/memories`
- `GET /api/experience`
- `POST /api/memories/:id/unlock` com JSON:

```json
{
  "answer": "sua resposta"
}
```

## Personalizacao rapida

- Coloque fotos em `public/media/fotos` (JPG/PNG/WEBP/GIF).
- Coloque videos em `public/media/videos` (MP4/WEBM/OGG/MOV).
- O backend usa os arquivos dessas pastas automaticamente na galeria, cards e video.
- Para corrigir foto desenquadrada, ajuste `IMAGE_FOCUS_MAP` em `server.js` (ex.: `"cap-1.jpeg": "center 30%"`).
- Edite textos/perguntas em `server.js`.
- Para nao deixar respostas no codigo, configure variaveis de ambiente:
  - `ANSWER_INICIO`
  - `ANSWER_PEDIDO`
  - `ANSWER_JORNADA`
  - `ANSWER_PRIMEIRA_VIAGEM`
  - `ANSWER_PARCERIA`
  - `ANSWER_CONTAGEM_REGRESSIVA`
  - `ANSWER_PROMESSA`
