"""Genera las plantillas de correo de Supabase Auth en español.

Uso: python3 supabase/correos/generar.py
Escribe un .html por correo en esta carpeta. Cada uno se pega en
Supabase → Authentication → Emails → Templates, con el asunto de ASUNTOS.
Las variables {{ .X }} las llena Supabase al mandar el correo.
"""

from pathlib import Path

AQUI = Path(__file__).parent
CONFIRMAR = "{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}"
PIE = (
    "Recibes este correo porque se usó esta dirección en TFX Academy. "
    "Es un aviso de tu cuenta y no se puede desactivar."
)

CORREOS = {
    "confirmar": {
        "plantilla": "Confirm signup",
        "asunto": "Confirma tu correo para entrar a la sala",
        "pre": "Un clic y ya estás dentro.",
        "titulo": "Hola{{ if .Data.nombre }}, {{ .Data.nombre }}{{ end }}. Confirma tu correo",
        "parrafos": ["Ya casi estás dentro. Confirma que este correo es tuyo y entras directo a la sala."],
        "cta": "Confirmar y entrar",
        "enlace": CONFIRMAR + "&type=email&next=/inicio",
        "nota": "Tu usuario es {{ .Email }}. Si no creaste esta cuenta, ignora este correo.",
    },
    "recuperar": {
        "plantilla": "Reset password",
        "asunto": "Restablece tu contraseña",
        "pre": "El enlace vence en 1 hora.",
        "titulo": "Crea una contraseña nueva",
        "parrafos": [
            "Alguien pidió restablecer la contraseña de tu cuenta {{ .Email }}. "
            "Usa el botón para crear una nueva. El enlace vence en 1 hora y solo funciona una vez."
        ],
        "cta": "Crear contraseña nueva",
        "enlace": CONFIRMAR + "&type=recovery",
        "nota": "Si no fuiste tú, ignora este correo. Tu contraseña actual sigue funcionando.",
    },
    "enlace": {
        "plantilla": "Magic link",
        "asunto": "Tu enlace para entrar a la sala",
        "pre": "Entra sin contraseña. Vence en 1 hora.",
        "titulo": "Entra a la sala",
        "parrafos": ["Pediste entrar sin contraseña. Usa el botón y entras directo. El enlace vence en 1 hora y solo funciona una vez."],
        "cta": "Entrar a la sala",
        "enlace": CONFIRMAR + "&type=email&next=/inicio",
        "nota": "Si no lo pediste tú, ignora este correo. Nadie puede entrar sin abrir este enlace.",
    },
    "cambio-correo": {
        "plantilla": "Change email address",
        "asunto": "Confirma tu correo nuevo",
        "pre": "Falta un paso para cambiar tu correo.",
        "titulo": "Confirma tu correo nuevo",
        "parrafos": [
            "Pediste cambiar el correo de tu cuenta de {{ .Email }} a {{ .NewEmail }}. "
            "Confirma con el botón y desde ahí entras con el correo nuevo."
        ],
        "cta": "Confirmar correo nuevo",
        "enlace": CONFIRMAR + "&type=email_change&next=/inicio",
        "nota": "Si no pediste este cambio, ignora este correo y tu cuenta se queda igual.",
    },
    "invitacion": {
        "plantilla": "Invite user",
        "asunto": "Ya tienes acceso a la sala",
        "pre": "Crea tu contraseña y entra.",
        "titulo": "Ya tienes acceso a la sala",
        "parrafos": ["Te dimos acceso a TFX Academy con el correo {{ .Email }}. Crea tu contraseña y entra a la sala."],
        "cta": "Crear mi contraseña",
        "enlace": CONFIRMAR + "&type=invite&next=/acceso/nueva",
        "nota": "Si el enlace ya no funciona, entra a la plataforma y elige Olvidé mi contraseña.",
    },
}

FUENTE = "'Schibsted Grotesk', Arial, Helvetica, sans-serif"


def html(c: dict) -> str:
    parrafos = "".join(
        f'<p style="margin:0 0 16px;color:#4A4538;font-size:16px;line-height:1.6">{p}</p>' for p in c["parrafos"]
    )
    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>{c["asunto"]}</title>
</head>
<body style="margin:0;padding:0;background:#EFEDE6">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">{c["pre"]}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#EFEDE6">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#FFFFFF;border-radius:10px;overflow:hidden;font-family:{FUENTE};color:#0F0D05">
<tr><td style="background:#000000;padding:20px 28px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="padding-right:10px;vertical-align:middle"><img src="{{{{ .SiteURL }}}}/correo/rayo.png" width="20" height="23" alt="" style="display:block;border:0"></td>
<td style="vertical-align:middle;color:#FFFFFF;font-weight:700;font-size:16px;font-family:{FUENTE}">TFX Academy</td>
</tr></table>
</td></tr>
<tr><td style="padding:32px 28px 28px">
<h1 style="margin:0 0 16px;font-size:26px;line-height:1.2;color:#0F0D05;font-family:{FUENTE}">{c["titulo"]}</h1>
{parrafos}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 20px"><tr>
<td style="background:#FFD248;border-radius:999px">
<a href="{c["enlace"]}" style="display:inline-block;padding:14px 24px;color:#000000;font-weight:700;font-size:16px;text-decoration:none;font-family:{FUENTE}">{c["cta"]}</a>
</td></tr></table>
<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#5C5647">{c["nota"]}</p>
<p style="margin:0;font-size:13px;line-height:1.6;color:#6E6857">Si el botón no abre, copia este enlace en tu navegador:<br><a href="{c["enlace"]}" style="color:#5C4A00;word-break:break-all">{c["enlace"]}</a></p>
</td></tr>
<tr><td style="background:#F7F6F2;padding:18px 28px;font-size:12px;line-height:1.6;color:#6E6857;font-family:{FUENTE}">{PIE}<br>TFX Academy</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
"""


if __name__ == "__main__":
    lineas = ["# Correos de acceso (Supabase Auth)", "", "Se pegan en Supabase → Authentication → Emails → Templates.", ""]
    for nombre, c in CORREOS.items():
        (AQUI / f"{nombre}.html").write_text(html(c), encoding="utf-8")
        lineas.append(f"- **{c['plantilla']}** → `{nombre}.html` · Asunto: {c['asunto']}")
    (AQUI / "README.md").write_text("\n".join(lineas) + "\n", encoding="utf-8")
    print("listo")
