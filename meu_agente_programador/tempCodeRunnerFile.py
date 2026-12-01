f",
    ".pdf",
}


# =========================================================
# ESTADO
# =========================================================

PROCESSOS_AGENTE = {}

HISTORICO_ACOES = []
HISTORICO_REAL = []

ESTADO_TAREFA = {}


def novo_estado_tarefa(prompt):
    return {
        "objetivo": str(prompt),
        "arquivos": [],
        "acoes": [],
        "erros": [],
        "dependencias": [],
        "pesquisas": [],
        "processos": [],
        "evidencias": [],
        "concluido": False,
        "respostas_rejeitadas": 0,
    }


def registrar_evidencia(tipo, resultado, sucesso):
    ESTADO_TAREFA.setdefault("evidencias", []).append(
        {
            "tipo": tipo,
            "sucesso": bool(sucesso),
            "resultado": truncar_texto(resultado, 4000),
        }
    )


# =========================================================
# UTILITÁRIOS
# =========================================================

def truncar_texto(texto, limite):
    texto = "" if texto is None else str(texto)

    if len(texto) <= limite:
        return texto

    return (
        texto[:limite]
        + f"\n\n[TRUNCADO: {limite} caracteres]"
    )


def caminho_relativo(caminho):
    try:
        p = Path(caminho).resolve()

        if PASTA_PROJETO:
            return str(
                p.relative_to(
                    PASTA_PROJETO.resolve()
                )
            )

        return str(p)

    except Exception:
        return str(caminho)
