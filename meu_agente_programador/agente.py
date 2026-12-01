
from pathlib import Path
import subprocess
import json
import re
import sys
import shutil
import os
import urllib.request
import urllib.parse
import urllib.error
import webbrowser
from html import unescape
from datetime import datetime

try:
    import ollama
except ImportError:
    ollama = None


# =========================================================
# CONFIGURAÇÃO
# =========================================================

MODEL_RAPIDO = "qwen2.5-coder:7b"
MODEL_FALLBACK = "qwen2.5-coder:7b"
MODEL = os.environ.get(
    "AGENTE_MODELO",
    MODEL_RAPIDO,
)

PASTA_AGENTE = Path(__file__).parent.resolve()
PASTA_PROJETO = None

MAX_ETAPAS = 24

MAX_ARQUIVO_LEITURA = 40_000
MAX_MAPA = 15_000
MAX_RESULTADO_FERRAMENTA = 25_000
MAX_PESQUISA_WEB = 15_000

TIMEOUT_PYTHON = 30
TIMEOUT_COMANDO = 180
TIMEOUT_OLLAMA = 300
OLLAMA_OPTIONS = {
    "temperature": 0,
    "num_ctx": 4096,
    "num_predict": 1536,
    "num_thread": os.cpu_count() or 1,
}

MODO_EXECUCAO = True


# =========================================================
# DIRETÓRIOS IGNORADOS
# =========================================================

IGNORAR_DIRETORIOS = {
    ".agente",
    ".git",
    ".venv",
    "venv",
    "__pycache__",
    "node_modules",
    ".idea",
    ".vscode",
    ".pytest_cache",
    ".mypy_cache",
    ".ruff_cache",
    "Resolve Project Backups",
    "resolve project backups",
    "backups",
    "dist",
    "build",
    ".next",
    ".nuxt",
    "coverage",
    "target",
    "bin",
    "obj",
}


# =========================================================
# EXTENSÕES IGNORADAS
# =========================================================

IGNORAR_EXTENSOES = {
    ".mp3",
    ".mp4",
    ".avi",
    ".mkv",
    ".mov",
    ".wav",
    ".flac",
    ".ogg",
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".webp",
    ".ico",
    ".bmp",
    ".zip",
    ".rar",
    ".7z",
    ".tar",
    ".gz",
    ".exe",
    ".dll",
    ".so",
    ".pyc",
    ".pyo",
    ".db",
    ".sqlite",
    ".sqlite3",
    ".bin",
    ".woff",
    ".woff2",
    ".ttf",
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


def eh_diretorio_ignorado(nome):
    return nome in IGNORAR_DIRETORIOS


def eh_arquivo_ignorado(arquivo):
    try:
        return (
            arquivo.suffix.lower()
            in IGNORAR_EXTENSOES
        )
    except Exception:
        return True


def arquivo_legivel(arquivo):
    if not arquivo.is_file():
        return False

    if eh_arquivo_ignorado(arquivo):
        return False

    try:
        return (
            arquivo.stat().st_size
            <= MAX_ARQUIVO_LEITURA
        )
    except Exception:
        return False


def dentro_do_projeto(caminho):
    if PASTA_PROJETO is None:
        return False

    try:
        Path(caminho).resolve().relative_to(
            PASTA_PROJETO.resolve()
        )

        return True

    except Exception:
        return False


def obter_caminho_seguro(caminho):
    if not PASTA_PROJETO:
        return None

    if not caminho:
        return None

    try:
        p = Path(caminho).expanduser()

        if not p.is_absolute():
            p = PASTA_PROJETO / p

        p = p.resolve()

        if not dentro_do_projeto(p):
            return None

        return p

    except Exception:
        return None


# =========================================================
# MEMÓRIA
# =========================================================

def pasta_memoria():
    if PASTA_PROJETO is None:
        return None

    pasta = PASTA_PROJETO / ".agente"

    pasta.mkdir(
        parents=True,
        exist_ok=True,
    )

    return pasta


def arquivo_memoria():
    pasta = pasta_memoria()

    if pasta is None:
        return None

    return pasta / "memoria.json"


def carregar_memoria():
    arquivo = arquivo_memoria()

    padrao = {
        "criado_em": datetime.now().isoformat(),
        "historico": [],
        "conhecimento": [],
        "aprendizados": [],
    }

    if not arquivo or not arquivo.exists():
        return padrao

    try:
        dados = json.loads(
            arquivo.read_text(
                encoding="utf-8"
            )
        )

        if not isinstance(dados, dict):
            return padrao

        dados.setdefault(
            "historico",
            [],
        )

        dados.setdefault(
            "conhecimento",
            [],
        )

        dados.setdefault(
            "aprendizados",
            [],
        )

        return dados

    except Exception:
        return padrao


def salvar_memoria(dados):
    arquivo = arquivo_memoria()

    if not arquivo:
        return

    try:
        arquivo.write_text(
            json.dumps(
                dados,
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )

    except Exception as erro:
        print(
            f"[AVISO] memória: {erro}"
        )


def registrar_memoria(texto):
    dados = carregar_memoria()

    historico = dados.setdefault(
        "historico",
        [],
    )

    historico.append(
        {
            "data": datetime.now().isoformat(),
            "texto": str(texto),
        }
    )

    dados["historico"] = historico[-100:]

    salvar_memoria(dados)


def registrar_conhecimento(
    assunto,
    resumo,
    fontes=None,
):
    dados = carregar_memoria()

    conhecimento = dados.setdefault(
        "conhecimento",
        [],
    )

    conhecimento.append(
        {
            "data": datetime.now().isoformat(),
            "assunto": assunto,
            "resumo": truncar_texto(
                resumo,
                12_000,
            ),
            "fontes": fontes or [],
        }
    )

    dados["conhecimento"] = conhecimento[-100:]

    salvar_memoria(dados)


def registrar_aprendizado(
    assunto,
    licao,
):
    dados = carregar_memoria()

    aprendizados = dados.setdefault(
        "aprendizados",
        [],
    )

    aprendizados.append(
        {
            "data": datetime.now().isoformat(),
            "assunto": truncar_texto(str(assunto), 200),
            "licao": truncar_texto(str(licao), 1000),
        }
    )

    dados["aprendizados"] = aprendizados[-50:]

    salvar_memoria(dados)


# =========================================================
# BACKUP
# =========================================================

def criar_backup(caminho):
    arquivo = obter_caminho_seguro(caminho)

    if arquivo is None:
        return (
            "ERRO: caminho fora do "
            "projeto autorizado."
        )

    if not arquivo.exists():
        return (
            "ERRO: arquivo não existe "
            "para backup."
        )

    try:
        pasta = (
            PASTA_PROJETO
            / ".agente"
            / "backups"
        )

        pasta.mkdir(
            parents=True,
            exist_ok=True,
        )

        relativo = arquivo.relative_to(
            PASTA_PROJETO
        )

        destino = (
            pasta
            / (
                str(relativo)
                + "."
                + datetime.now().strftime(
                    "%Y%m%d_%H%M%S_%f"
                )
                + ".bak"
            )
        )

        destino.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        shutil.copy2(
            arquivo,
            destino,
        )

        if not destino.exists():
            return (
                "ERRO: backup não foi criado."
            )

        return (
            f"Backup criado: {destino}"
        )

    except Exception as erro:
        return (
            f"ERRO ao criar backup: {erro}"
        )


# =========================================================
# SISTEMA DE ARQUIVOS
# =========================================================

def mapear_projeto():
    if PASTA_PROJETO is None:
        return (
            False,
            "ERRO: nenhum projeto selecionado.",
        )

    linhas = []

    try:
        for raiz, diretorios, nomes in os.walk(
            PASTA_PROJETO
        ):

            diretorios[:] = [
                d
                for d in diretorios
                if not eh_diretorio_ignorado(d)
            ]

            raiz_path = Path(raiz)

            try:
                nivel = len(
                    raiz_path.relative_to(
                        PASTA_PROJETO
                    ).parts
                )

            except Exception:
                nivel = 0

            prefixo = "    " * nivel

            for diretorio in sorted(
                diretorios
            ):
                linhas.append(
                    f"{prefixo}+ {diretorio}/"
                )

            for nome in sorted(nomes):
                caminho = (
                    raiz_path / nome
                )

                if eh_arquivo_ignorado(
                    caminho
                ):
                    continue

                linhas.append(
                    f"{prefixo}- {nome}"
                )

        return (
            True,
            truncar_texto(
                "\n".join(linhas),
                MAX_MAPA,
            ),
        )

    except Exception as erro:
        return (
            False,
            f"ERRO ao mapear: {erro}",
        )


def listar_arquivos():
    return mapear_projeto()


def analisar_projeto():
    if PASTA_PROJETO is None:
        return False, "ERRO: nenhum projeto selecionado."

    marcadores = {
        "Python": ("pyproject.toml", "requirements.txt", "Pipfile", "setup.py"),
        "Node": ("package.json", "package-lock.json", "pnpm-lock.yaml", "yarn.lock"),
        "Django": ("manage.py",),
        "Docker": ("Dockerfile", "docker-compose.yml", "compose.yml"),
        "Frontend": ("vite.config.js", "vite.config.ts", "src", "public"),
    }

    encontrados = []
    for tecnologia, nomes in marcadores.items():
        if any((PASTA_PROJETO / nome).exists() for nome in nomes):
            encontrados.append(tecnologia)

    comandos = [
        "python", "pip", "node", "npm", "npx", "pnpm",
        "yarn", "git", "docker",
    ]
    disponiveis = {
        comando: bool(shutil.which(comando))
        for comando in comandos
    }

    return True, json.dumps(
        {
            "tecnologias_detectadas": encontrados,
            "comandos_disponiveis": disponiveis,
            "projeto": str(PASTA_PROJETO),
        },
        ensure_ascii=False,
        indent=2,
    )


def ler_arquivo(caminho):
    arquivo = obter_caminho_seguro(
        caminho
    )

    if arquivo is None:
        return (
            False,
            "ERRO: caminho fora do "
            "projeto autorizado.",
        )

    if not arquivo.exists():
        return (
            True,
            f"Arquivo NÃO existe: {caminho}",
        )

    if arquivo.is_dir():
        return (
            False,
            "ERRO: o caminho é uma pasta.",
        )

    if not arquivo_legivel(arquivo):
        return (
            False,
            "ERRO: arquivo não pode "
            "ser lido pelo agente.",
        )

    try:
        conteudo = arquivo.read_text(
            encoding="utf-8",
            errors="replace",
        )

        return (
            True,
            truncar_texto(
                conteudo,
                MAX_ARQUIVO_LEITURA,
            ),
        )

    except Exception as erro:
        return (
            False,
            f"ERRO ao ler arquivo: {erro}",
        )


def verificar_arquivo(caminho):
    arquivo = obter_caminho_seguro(
        caminho
    )

    if arquivo is None:
        return (
            False,
            "ERRO: caminho fora do "
            "projeto autorizado.",
        )

    if not arquivo.exists():
        return (
            True,
            f"Arquivo NÃO existe: {caminho}",
        )

    if arquivo.is_dir():
        return (
            True,
            f"Pasta existe: {caminho}",
        )

    tamanho = arquivo.stat().st_size

    return (
        True,
        (
            f"Arquivo existe: {caminho}\n"
            f"Tamanho: {tamanho} bytes"
        ),
    )


# =========================================================
# SINTAXE PYTHON
# =========================================================

def verificar_sintaxe_python(arquivo):
    try:
        resultado = subprocess.run(
            [
                sys.executable,
                "-m",
                "py_compile",
                str(arquivo),
            ],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=120,
        )

        if resultado.returncode == 0:
            return (
                True,
                "Sintaxe Python OK.",
            )

        erro = (
            resultado.stderr
            or resultado.stdout
            or "Erro desconhecido."
        )

        return (
            False,
            "ERRO DE SINTAXE:\n"
            + truncar_texto(
                erro,
                MAX_RESULTADO_FERRAMENTA,
            ),
        )

    except Exception as erro:
        return (
            False,
            f"ERRO ao verificar sintaxe: {erro}",
        )


# =========================================================
# ESCREVER ARQUIVO
# =========================================================

def escrever_arquivo(
    caminho,
    conteudo,
):
    if not MODO_EXECUCAO:
        return (
            False,
            "ERRO: criação bloqueada.",
        )

    arquivo = obter_caminho_seguro(
        caminho
    )

    if arquivo is None:
        return (
            False,
            "ERRO: caminho fora do "
            "projeto autorizado.",
        )

    if conteudo is None:
        return (
            False,
            "ERRO: conteúdo não informado.",
        )

    try:
        backup = (
            "Arquivo novo; "
            "backup não necessário."
        )

        if arquivo.exists():

            if arquivo.is_dir():
                return (
                    False,
                    "ERRO: o caminho é uma pasta.",
                )

            backup = criar_backup(
                caminho
            )

            if backup.startswith("ERRO"):
                return (
                    False,
                    backup,
                )

        arquivo.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        arquivo.write_text(
            str(conteudo),
            encoding="utf-8",
        )

        if not arquivo.exists():
            return (
                False,
                "ERRO: arquivo não existe "
                "após gravação.",
            )

        resultado = (
            "Arquivo criado/gravado "
            f"com sucesso: {caminho}\n"
            f"{backup}"
        )

        if arquivo.suffix.lower() == ".py":

            ok, mensagem = (
                verificar_sintaxe_python(
                    arquivo
                )
            )

            resultado += (
                "\n\n"
                + mensagem
            )

            if not ok:
                return (
                    False,
                    resultado,
                )

        return (
            True,
            resultado,
        )

    except Exception as erro:
        return (
            False,
            f"ERRO ao escrever arquivo: {erro}",
        )


# =========================================================
# ALTERAR ARQUIVO
# =========================================================

def alterar_arquivo(
    caminho,
    conteudo,
):
    arquivo = obter_caminho_seguro(
        caminho
    )

    if arquivo is None:
        return (
            False,
            "ERRO: caminho fora do "
            "projeto autorizado.",
        )

    if not arquivo.exists():
        return (
            False,
            f"ERRO: arquivo não encontrado: "
            f"{caminho}",
        )

    if arquivo.is_dir():
        return (
            False,
            "ERRO: o caminho é uma pasta.",
        )

    return escrever_arquivo(
        caminho,
        conteudo,
    )


# =========================================================
# EXCLUIR
# =========================================================

def excluir_arquivo(caminho):
    if not MODO_EXECUCAO:
        return (
            False,
            "ERRO: exclusão bloqueada.",
        )

    arquivo = obter_caminho_seguro(
        caminho
    )

    if arquivo is None:
        return (
            False,
            "ERRO: caminho fora do "
            "projeto autorizado.",
        )

    if not arquivo.exists():
        return (
            False,
            f"ERRO: arquivo não encontrado: "
            f"{caminho}",
        )

    if arquivo.is_dir():
        return (
            False,
            "ERRO: exclusão de diretórios "
            "não permitida.",
        )

    try:
        backup = criar_backup(
            caminho
        )

        if backup.startswith("ERRO"):
            return (
                False,
                backup,
            )

        arquivo.unlink()

        if arquivo.exists():
            return (
                False,
                "ERRO: arquivo ainda existe "
                "após exclusão.",
            )

        return (
            True,
            (
                f"Arquivo excluído: {caminho}\n"
                f"{backup}"
            ),
        )

    except Exception as erro:
        return (
            False,
            f"ERRO ao excluir: {erro}",
        )


# =========================================================
# WEB
# =========================================================

def _html_para_texto(html):
    html = re.sub(
        r"<script[\s\S]*?</script>",
        " ",
        html,
        flags=re.I,
    )

    html = re.sub(
        r"<style[\s\S]*?</style>",
        " ",
        html,
        flags=re.I,
    )

    html = re.sub(
        r"<[^>]+>",
        " ",
        html,
    )

    return re.sub(
        r"\s+",
        " ",
        unescape(html),
    ).strip()


def pesquisar_web(query):
    """
    Pesquisa a internet sem depender
    de API paga.

    O agente utiliza essa ferramenta
    quando precisa aprender uma biblioteca,
    framework, API, versão ou tecnologia.
    """

    if not query:
        return (
            False,
            "ERRO: consulta vazia.",
        )

    try:
        url = (
            "https://html.duckduckgo.com/html/?q="
            + urllib.parse.quote(
                str(query)
            )
        )

        requisicao = (
            urllib.request.Request(
                url,
                headers={
                    "User-Agent": (
                        "Mozilla/5.0 "
                        "(Windows NT 10.0; Win64; x64) "
                        "AgenteProgramador/2.0"
                    )
                },
            )
        )

        with urllib.request.urlopen(
            requisicao,
            timeout=20,
        ) as resposta:

            html = resposta.read().decode(
                "utf-8",
                errors="replace",
            )

        resultados = []

        blocos = re.findall(
            r'<div class="result[^>]*>'
            r'([\s\S]*?)'
            r'</div>\s*</div>',
            html,
            flags=re.I,
        )

        for bloco in blocos:

            match = re.search(
                r'class="result__a"'
                r'[^>]*href="([^"]+)"'
                r'[^>]*>'
                r'([\s\S]*?)</a>',
                bloco,
                flags=re.I,
            )

            if not match:
                continue

            href = unescape(
                match.group(1)
            )

            titulo = _html_para_texto(
                match.group(2)
            )

            if href.startswith("//"):
                href = "https:" + href

            texto = _html_para_texto(
                bloco
            )

            resultados.append(
                {
                    "titulo": titulo,
                    "url": href,
                    "texto": truncar_texto(
                        texto,
                        3000,
                    ),
                }
            )

            if len(resultados) >= 8:
                break

        if not resultados:

            links = re.findall(
                r'href="(https?://[^"]+)"'
                r'[^>]*>(.*?)</a>',
                html,
                flags=re.I,
            )

            for href, titulo in links[:8]:

                resultados.append(
                    {
                        "titulo":
                            _html_para_texto(
                                titulo
                            ),
                        "url":
                            unescape(href),
                        "texto": "",
                    }
                )

        if not resultados:
            return (
                False,
                "Nenhum resultado encontrado.",
            )

        texto = "\n\n".join(
            (
                f"[{i + 1}] "
                f"{item['titulo']}\n"
                f"URL: {item['url']}\n"
                f"{item['texto']}"
            )
            for i, item in enumerate(
                resultados
            )
        )

        return (
            True,
            truncar_texto(
                texto,
                MAX_PESQUISA_WEB,
            ),
        )

    except Exception as erro:
        return (
            False,
            f"ERRO na pesquisa web: {erro}",
        )


def buscar_documentacao(query):
    return pesquisar_web(
        "official documentation "
        + str(query)
    )


def baixar_url(url):
    if not re.match(
        r"^https?://",
        str(url or ""),
        flags=re.I,
    ):
        return (
            False,
            "ERRO: URL HTTP/HTTPS obrigatória.",
        )

    try:
        requisicao = (
            urllib.request.Request(
                url,
                headers={
                    "User-Agent":
                        "Mozilla/5.0 "
                        "AgenteProgramador/2.0"
                },
            )
        )

        with urllib.request.urlopen(
            requisicao,
            timeout=30,
        ) as resposta:

            conteudo = (
                resposta.read()
                .decode(
                    "utf-8",
                    errors="replace",
                )
            )

        texto = _html_para_texto(
            conteudo
        )

        return (
            True,
            truncar_texto(
                texto,
                MAX_PESQUISA_WEB,
            ),
        )

    except Exception as erro:
        return (
            False,
            f"ERRO ao acessar URL: {erro}",
        )


# =========================================================
# EXECUTAR COMANDO
# =========================================================

def executar_comando(
    comando,
    timeout=TIMEOUT_COMANDO,
):
    if not MODO_EXECUCAO:
        return (
            False,
            "ERRO: execução bloqueada.",
        )

    if not comando:
        return (
            False,
            "ERRO: comando não informado.",
        )

    try:
        resultado = subprocess.run(
            comando,
            cwd=PASTA_PROJETO,
            shell=True,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
        )

        saida = (
            f"Código de saída: "
            f"{resultado.returncode}\n\n"
            f"STDOUT:\n"
            f"{resultado.stdout}\n\n"
            f"STDERR:\n"
            f"{resultado.stderr}"
        )

        return (
            resultado.returncode == 0,
            truncar_texto(
                saida,
                MAX_RESULTADO_FERRAMENTA,
            ),
        )

    except subprocess.TimeoutExpired:
        return (
            False,
            (
                f"ERRO: comando excedeu "
                f"{timeout}s. "
                "Para servidores ou processos "
                "persistentes use segundo_plano=true."
            ),
        )

    except Exception as erro:
        return (
            False,
            f"ERRO ao executar comando: {erro}",
        )


# =========================================================
# EXECUTAR PYTHON
# =========================================================

def executar_python(
    caminho,
    entrada=None,
    timeout=TIMEOUT_PYTHON,
    segundo_plano=False,
):
    if not MODO_EXECUCAO:
        return (
            False,
            "ERRO: execução bloqueada.",
        )

    arquivo = obter_caminho_seguro(
        caminho
    )

    if arquivo is None:
        return (
            False,
            "ERRO: caminho fora do "
            "projeto autorizado.",
        )

    if not arquivo.exists():
        return (
            False,
            f"ERRO: arquivo não encontrado: "
            f"{caminho}",
        )

    if arquivo.is_dir():
        return (
            False,
            f"ERRO: o caminho é uma pasta: "
            f"{caminho}",
        )

    if arquivo.suffix.lower() != ".py":
        return (
            False,
            "ERRO: executar_python "
            "exige arquivo .py.",
        )

    chave = str(
        arquivo.resolve()
    )

    if segundo_plano:
        limpar_processos_antigos(exceto_chave=chave)

    existente = (
        PROCESSOS_AGENTE.get(chave)
    )

    if existente:

        processo = existente.get(
            "processo"
        )

        if (
            processo
            and processo.poll() is None
        ):
            return (
                True,
                (
                    "Processo já em execução.\n"
                    f"PID: {processo.pid}\n"
                    f"Arquivo: {caminho}"
                ),
            )

        PROCESSOS_AGENTE.pop(
            chave,
            None,
        )

    try:
        processo = subprocess.Popen(
            [
                sys.executable,
                str(arquivo),
            ],
            cwd=PASTA_PROJETO,
            stdin=(subprocess.DEVNULL if segundo_plano else subprocess.PIPE),
            stdout=(subprocess.DEVNULL if segundo_plano else subprocess.PIPE),
            stderr=(subprocess.DEVNULL if segundo_plano else subprocess.PIPE),
            text=True,
            encoding="utf-8",
            errors="replace",
        )

        if segundo_plano:

            PROCESSOS_AGENTE[chave] = {
                "processo": processo,
                "arquivo": chave,
                "inicio":
                    datetime.now().isoformat(),
            }

            return (
                True,
                (
                    "Python iniciado "
                    "em segundo plano.\n"
                    f"PID: {processo.pid}\n"
                    f"Arquivo: {caminho}"
                ),
            )

        try:

            stdout, stderr = (
                processo.communicate(
                    input=(
                        None
                        if entrada is None
                        else str(entrada)
                    ),
                    timeout=timeout,
                )
            )

            ok = (
                processo.returncode == 0
            )

            resultado = (
                "Python executado.\n"
                f"Código de saída: "
                f"{processo.returncode}\n\n"
                f"STDOUT:\n"
                f"{stdout}\n\n"
                f"STDERR:\n"
                f"{stderr}"
            )

            return (
                ok,
                truncar_texto(
                    resultado,
                    MAX_RESULTADO_FERRAMENTA,
                ),
            )

        except subprocess.TimeoutExpired:

            processo.kill()

            stdout, stderr = (
                processo.communicate()
            )

            return (
                False,
                truncar_texto(
                    (
                        f"ERRO: Python excedeu "
                        f"{timeout}s.\n"
                        f"STDOUT:\n{stdout}\n"
                        f"STDERR:\n{stderr}\n\n"
                        "O programa pode ser "
                        "interativo ou estar travado. "
                        "Para servidor/aplicação "
                        "persistente use "
                        "segundo_plano=true."
                    ),
                    MAX_RESULTADO_FERRAMENTA,
                ),
            )

    except Exception as erro:
        return (
            False,
            f"ERRO ao executar Python: {erro}",
        )


# =========================================================
# ABRIR APLICAÇÃO
# =========================================================

def abrir_aplicacao(caminho):
    arquivo = obter_caminho_seguro(
        caminho
    )

    if (
        arquivo is None
        or not arquivo.exists()
    ):
        return (
            False,
            "ERRO: arquivo não encontrado.",
        )

    try:

        if sys.platform.startswith(
            "win"
        ):
            os.startfile(
                str(arquivo)
            )

        elif sys.platform == "darwin":

            subprocess.Popen(
                [
                    "open",
                    str(arquivo),
                ]
            )

        else:

            subprocess.Popen(
                [
                    "xdg-open",
                    str(arquivo),
                ]
            )

        return (
            True,
            f"Aplicação aberta: {caminho}",
        )

    except Exception as erro:
        return (
            False,
            f"ERRO ao abrir aplicação: {erro}",
        )


# =========================================================
# ENCERRAR PROCESSO
# =========================================================

def limpar_processos_antigos(exceto_chave=None):
    """Encerra todos os processos registrados,
    exceto o da chave informada. Usado antes de
    iniciar um novo processo em segundo plano."""
    encerrados = []

    for chave, dados in list(
        PROCESSOS_AGENTE.items()
    ):
        if exceto_chave is not None and (
            chave == exceto_chave
        ):
            continue

        processo = dados.get("processo")
        PROCESSOS_AGENTE.pop(chave, None)

        if processo is None:
            continue

        if processo.poll() is None:
            try:
                processo.terminate()
                try:
                    processo.wait(timeout=5)
                except Exception:
                    processo.kill()
                encerrados.append(
                    f"PID {processo.pid}"
                )
            except Exception:
                pass

    return encerrados


def encerrar_processo(alvo):
    alvo = str(
        alvo or ""
    ).strip()

    for chave, dados in list(
        PROCESSOS_AGENTE.items()
    ):

        processo = dados.get(
            "processo"
        )

        if not processo:
            continue

        if (
            alvo == str(processo.pid)
            or alvo == chave
            or alvo == dados.get(
                "arquivo"
            )
        ):

            try:

                if sys.platform.startswith("win"):
                    subprocess.run(
                        ["taskkill", "/PID", str(processo.pid), "/T", "/F"],
                        capture_output=True,
                        text=True,
                        timeout=10,
                    )
                else:
                    processo.terminate()

                try:
                    processo.wait(
                        timeout=5
                    )

                except subprocess.TimeoutExpired:

                    processo.kill()

                    processo.wait(
                        timeout=5
                    )

                PROCESSOS_AGENTE.pop(
                    chave,
                    None,
                )

                return (
                    True,
                    (
                        f"Processo "
                        f"{processo.pid} encerrado."
                    ),
                )

            except Exception as erro:

                return (
                    False,
                    (
                        "ERRO ao encerrar "
                        f"processo: {erro}"
                    ),
                )

    return (
        False,
        "ERRO: processo não registrado "
        "pelo agente.",
    )


def verificar_processos():
    ativos = []

    for chave, dados in list(PROCESSOS_AGENTE.items()):
        processo = dados.get("processo")

        if processo is None:
            PROCESSOS_AGENTE.pop(chave, None)
            continue

        codigo = processo.poll()
        if codigo is None:
            ativos.append(
                f"PID {processo.pid}: ativo ({dados.get('arquivo', chave)})"
            )
        else:
            PROCESSOS_AGENTE.pop(chave, None)
            ativos.append(
                f"PID {processo.pid}: encerrado (código {codigo})"
            )

    if not ativos:
        return True, "Nenhum processo registrado."

    return True, "\n".join(ativos)


# =========================================================
# INSTALAR DEPENDÊNCIA
# =========================================================

def instalar_dependencia(pacote):
    pacote = str(
        pacote or ""
    ).strip()

    if not re.fullmatch(
        r"[A-Za-z0-9_.\-]+"
        r"(?:==[A-Za-z0-9_.\-]+)?",
        pacote,
    ):
        return (
            False,
            "ERRO: nome de pacote inválido.",
        )

    return executar_comando(
        (
            f'"{sys.executable}" '
            f'-m pip install "{pacote}"'
        ),
        timeout=300,
    )


# =========================================================
# FERRAMENTAS
# =========================================================

FERRAMENTAS = {
    "listar_arquivos",
    "analisar_projeto",
    "ler_arquivo",
    "verificar_arquivo",
    "criar_arquivo",
    "alterar_arquivo",
    "excluir_arquivo",
    "verificar_sintaxe",
    "executar_python",
    "executar",
    "instalar_dependencia",
    "encerrar_processo",
    "verificar_processos",
    "pesquisar_web",
    "buscar_documentacao",
    "baixar_url",
    "abrir_aplicacao",
}


# =========================================================
# JSON DO MODELO
# =========================================================

def limpar_json_modelo(texto):
    if not texto:
        return None

    texto = str(texto).strip()

    texto = re.sub(
        r"^```(?:json)?\s*",
        "",
        texto,
        flags=re.I,
    )

    texto = re.sub(
        r"\s*```$",
        "",
        texto,
    )

    candidatos = [
        texto
    ]

    if (
        "{"
        in texto
        and "}"
        in texto
    ):
        inicio = texto.find("{")
        fim = texto.rfind("}")

        candidatos.append(
            texto[
                inicio:
                fim + 1
            ]
        )

    for candidato in candidatos:

        try:

            dados = json.loads(
                candidato
            )

            if isinstance(
                dados,
                dict,
            ):
                return dados

        except Exception:
            pass

    return None


# =========================================================
# DETECÇÃO DE PEDIDO OPERACIONAL
# =========================================================

def pedido_operacional(prompt):
    """
    Distingue se o pedido exige execução operacional de ferramentas
    (criar, alterar, rodar código) ou se é conversacional / explicativo /
    planejamento prévio (mesmo que contenha palavras como 'criar' ou 'tela').
    """
    texto = str(prompt).strip().lower()

    if not texto:
        return False

    # 1. Indicadores explícitos de explicação, pergunta ou planejamento
    # Se o usuário diz "antes de criar me explique", "como você vai criar", "não crie ainda",
    # a intenção é primariamente conversacional/explicativa!
    indicadores_explicacao_ou_inibicao = [
        "antes de criar", "antes de construir", "antes de fazer",
        "antes de programar", "antes de executar", "antes de começar",
        "me explique", "me explica", "explique", "explicar",
        "me diga como", "me fale como", "me mostre como",
        "como você vai", "como vc vai", "como você faria", "como vc faria",
        "como fazer", "como funciona", "como funcionaria", "como criar",
        "qual o plano", "qual seria o plano", "planeje como",
        "não crie ainda", "nao crie ainda", "não execute", "nao execute",
        "não faça ainda", "nao faca ainda", "não rode ainda", "nao rode ainda",
        "apenas me explique", "só me explique", "so me explique",
        "apenas explique", "só explique", "so explique",
        "o que você acha", "o que vc acha",
        "o que é", "o que e ", "o que significa", "o que são",
        "qual a diferença", "qual é a diferença", "qual a diferenca",
        "quais os passos", "quais as etapas", "passo a passo de como",
        "me dê uma ideia", "me de uma ideia", "dê ideias",
        "escreva uma mensagem", "escreva um texto", "crie uma frase", "faça uma frase",
        "resuma", "traduza", "ola", "olá", "bom dia", "boa tarde", "boa noite",
        "tudo bem", "quem é você", "quem e voce"
    ]

    # Se contiver ordem explícita de salvar arquivo imediato, como:
    # "crie o arquivo teste.py", "salve no arquivo x.py", aí sim tem foco operacional
    ordem_arquivo_direta = any(
        p in texto for p in [
            "crie o arquivo", "crie um arquivo", "salve o arquivo", "salve no arquivo",
            "edite o arquivo", "altere o arquivo", "exclua o arquivo", "delete o arquivo",
            "execute o arquivo", "rode o arquivo", "instale o pacote", "pip install"
        ]
    )

    for ind in indicadores_explicacao_ou_inibicao:
        if ind in texto:
            if ordem_arquivo_direta and not any(inib in texto for inib in ["antes de", "não ", "nao ", "apenas", "só "]):
                return True
            return False

    # 2. Termos operacionais que exigem ferramentas
    termos_operacionais = [
        "crie", "criar", "gere", "desenvolva", "desenvolver",
        "implemente", "implementar", "programe", "programar",
        "faça um", "faça uma", "faca um", "faca uma",
        "construa", "construir", "altere", "alterar",
        "modifique", "modificar", "edite", "editar",
        "corrija", "corrigir", "execute", "executar",
        "rode", "rodar", "instale", "instalar", "teste o",
        "publique", "hospede", "deploy", "servidor",
        "arquivo", "aplicativo", "interface gráfica", "interface grafica",
        "janela", "tela de", "sistema de"
    ]

    return any(
        termo in texto
        for termo in termos_operacionais
    )


def analisar_requisitos(prompt):
    texto = str(prompt).lower()
    palavras = set(re.findall(r"[a-zá-ú]+", texto))
    interface = any(
        termo in texto
        for termo in (
            "tela", "visual", "gráfica", "grafica", "janela",
            "site", "página", "pagina", "dashboard", "frontend",
        )
    )
    web = any(
        termo in texto
        for termo in ("site", "web", "html", "frontend", "dashboard")
    )
    persistente = any(
        termo in texto
        for termo in ("servidor", "api", "backend", "flask", "fastapi", "node")
    )
    interativo = "input" in texto or "peça" in texto or "p peça" in texto

    if "api" in texto or "backend" in texto:
        if "node" in texto or "express" in texto:
            tecnologia = "Node.js/Express"
        else:
            tecnologia = "Python/FastAPI ou Flask, conforme o projeto"
    elif web:
        tecnologia = "HTML/CSS/JavaScript; servidor se necessário"
    elif interface:
        tecnologia = "Tkinter para GUI Python, sem dependência externa quando possível"
    elif "python" in palavras:
        tecnologia = "Python"
    else:
        tecnologia = "a tecnologia existente mais compatível"

    return {
        "objetivo": str(prompt),
        "operacional": pedido_operacional(prompt),
        "interface": interface,
        "web": web,
        "persistente": persistente or interface,
        "interativo": interativo,
        "tecnologia_preferida": tecnologia,
        "criterios": [
            "arquivos necessários existem",
            "sintaxe e referências estão válidas",
            "execução ou processo foi verificado",
            "resultado observado atende ao pedido",
        ],
    }


def orientacao_proximo_passo(prompt, historico):
    if not historico:
        return ""

    texto = str(prompt).lower()
    sucessos = [item for item in historico if item.get("sucesso")]
    if not sucessos:
        return ""

    ultimo = sucessos[-1]
    tipo_ultimo = ultimo.get("tipo")
    acao_ultima = ultimo.get("acao", {})

    if tipo_ultimo in {"criar_arquivo", "alterar_arquivo"}:
        caminho = acao_ultima.get("caminho", "")
        if any(termo in texto for termo in ["execute", "executar", "rode", "rodar", "teste"]):
            if str(caminho).lower().endswith(".py"):
                return (
                    f"DIRETRIZ DE PROGRESSO: O arquivo '{caminho}' já foi criado com sucesso! "
                    f"O seu PRÓXIMO PASSO OBRIGATÓRIO é EXECUTAR esse arquivo usando "
                    f"'executar_python' com 'caminho': '{caminho}'. "
                    f"NÃO use criar_arquivo novamente para o mesmo arquivo!"
                )

    if tipo_ultimo in {"executar_python", "executar"}:
        return (
            "DIRETRIZ DE PROGRESSO: O código foi executado com sucesso e os resultados foram obtidos. "
            "Se a tarefa solicitada pelo usuário foi cumprida, finalize agora usando 'finalizar' "
            "ou 'responder' com um resumo claro."
        )

    return ""


# =========================================================
# PROMPT DO AGENTE
# =========================================================

def construir_prompt(
    prompt,
    mapa,
    historico,
):

    memoria = carregar_memoria()

    conhecimentos = (
        memoria
        .get(
            "conhecimento",
            [],
        )[-8:]
    )

    conhecimento_texto = "\n".join(
        (
            f"- {item.get('assunto')}: "
            f"{item.get('resumo', '')}"
        )
        for item in conhecimentos
    )

    historico_texto = json.dumps(
        historico,
        ensure_ascii=False,
        indent=2,
    )

    requisitos = json.dumps(
        analisar_requisitos(prompt),
        ensure_ascii=False,
        indent=2,
    )

    aprendizados = memoria.get("aprendizados", [])[-6:]
    aprendizados_texto = "\n".join(
        f"- [{item.get('assunto')}]: {item.get('licao')}"
        for item in aprendizados
    ) if aprendizados else "Nenhum aprendizado anterior registrado ainda."

    orientacao = orientacao_proximo_passo(prompt, historico)
    secao_orientacao = f"""
==================================================
DIRETRIZ IMEDIATA DO PRÓXIMO PASSO
==================================================
{orientacao}
""" if orientacao else ""

    return f"""
Você é um agente de engenharia de software
autônomo executando localmente no Windows.

Sua função é transformar pedidos do usuário
em software REAL funcionando.

PENSE COMO UM ENGENHEIRO RESPONSÁVEL:
extraia o objetivo, as restrições e os critérios
de aceitação; escolha um plano mínimo; execute uma
ação por vez; confira o resultado observado; procure
erros, dependências ausentes e referências indefinidas;
corrija a causa e repita o teste. Nunca confunda uma
intenção escrita com uma ação executada.

Você NÃO deve apenas explicar como fazer.
Quando o usuário pedir para criar,
alterar, programar, executar, testar,
publicar ou hospedar, você deve agir.

==================================================
MODELO
==================================================

{MODEL}

==================================================
PROJETO
==================================================

{PASTA_PROJETO}

==================================================
PEDIDO
==================================================

{prompt}
{secao_orientacao}
==================================================
LIÇÕES E APRENDIZADOS DE TAREFAS ANTERIORES
==================================================

{truncar_texto(aprendizados_texto, 8_000)}

==================================================
ANÁLISE DETERMINÍSTICA DOS REQUISITOS
==================================================

{requisitos}

==================================================
MAPA DO PROJETO
==================================================

{truncar_texto(mapa, MAX_MAPA)}

==================================================
CONHECIMENTO WEB JÁ APRENDIDO
==================================================

{truncar_texto(
    conhecimento_texto,
    10_000,
)}

==================================================
RESULTADOS REAIS DA TAREFA
==================================================

{truncar_texto(
    historico_texto,
    15_000,
)}

ESTADO ESTRUTURADO DA TAREFA

{truncar_texto(
    json.dumps(
        ESTADO_TAREFA,
        ensure_ascii=False,
        indent=2,
    ),
    10_000,
)}

==================================================
REGRAS
==================================================

1. Retorne SOMENTE JSON válido.

2. Escolha UMA ferramenta por resposta.

3. Nunca invente resultados.

4. Sempre considere os RESULTADOS REAIS.

5. Se uma ferramenta falhar, leia o erro
   e escolha uma nova estratégia.

6. Se o problema puder ser corrigido,
   corrija o código e execute novamente.

7. Não fique repetindo exatamente a mesma
   ação sem mudar nada.

8. Se você não souber uma biblioteca,
   framework, API, versão, comando ou
   tecnologia necessária, PESQUISE NA WEB.

9. Para pesquisa técnica, prefira
   documentação oficial e fontes primárias.

10. Depois da pesquisa, use o conhecimento
    obtido para programar.

11. Não pesquise indefinidamente.
    Pesquise, aprenda e implemente.

12. Depois de criar ou alterar código,
    valide o resultado.

13. Python deve ter a sintaxe verificada.

14. Depois de criar código executável,
    execute quando isso fizer sentido.

15. Se houver erro de execução,
    analise o erro e tente corrigir.

16. Se o usuário pedir uma aplicação
    visual, uma aplicação somente de
    console NÃO satisfaz o pedido.

17. Para GUI Python, escolha a biblioteca
    adequada, como Tkinter, PySide ou PyQt.

18. Para frontend, escolha a tecnologia
    adequada ao projeto, como HTML/CSS/JS,
    React, Vue etc.

19. Para backend, escolha a tecnologia
    adequada, como FastAPI, Django,
    Flask, Node/Express etc.

20. Para banco de dados, escolha uma
    solução adequada ao contexto.

21. Para servidores persistentes,
    utilize segundo_plano=true.

22. Para aplicações Python que precisam
    de entrada, utilize o campo entrada.

23. Para deploy/hospedagem, use as ferramentas
    disponíveis e comandos de CLI quando
    estiverem instalados.

24. Nunca invente credenciais.

25. Se uma tecnologia exigir instalação,
    use instalar_dependencia ou executar.

26. Se o projeto já possuir uma tecnologia,
    respeite a arquitetura existente.

27. Antes de criar arquivos desnecessários,
    examine o projeto.

28. Uma tarefa complexa pode exigir várias
    etapas.

29. Só finalize quando houver evidência
    suficiente.

30. O objetivo é entregar SOFTWARE FUNCIONANDO,
    não somente código escrito.

31. Para tarefas operacionais, nunca use responder
    para anunciar intenção. Use uma ferramenta.

32. Antes de escolher tecnologia ou instalar algo,
    use analisar_projeto. Preserve a arquitetura e
    as versões já existentes.

33. Instale somente dependências realmente necessárias.
    Prefira a ferramenta oficial do ecossistema detectado:
    pip para Python, npm/pnpm/yarn para Node e Docker
    somente quando o projeto já usar containers.

34. Se houver mais de uma opção válida, compare
    compatibilidade, manutenção, simplicidade e o que
    já existe no projeto. Se houver dúvida técnica,
    use buscar_documentacao antes de instalar.

35. Nunca instale uma tecnologia apenas por preferência.
    Verifique primeiro se o comando e a dependência já
    estão disponíveis.

36. "calculadora" sem pedido explícito de terminal ou
    console exige uma aplicação visual funcional, preferencialmente
    Tkinter sem dependência externa. Crie botões, visor e operações
    básicas, execute em segundo_plano=true e verifique o processo ativo.

37. Pedidos de página, site, dashboard ou calculadora
    web exigem arquivos HTML/CSS/JavaScript e, quando
    necessário, um servidor persistente.

38. Programas que usam input() devem ser executados
    com o campo entrada preenchido. Servidores e GUIs
    devem usar segundo_plano=true e depois verificar_processos.

39. Só finalize depois de executar verificar_processos
    para uma aplicação persistente e confirmar processo ativo.

40. Antes de finalizar, faça uma revisão crítica:
    confirme que cada arquivo citado existe, que os
    nomes usados estão definidos, que a sintaxe foi
    validada e que o comportamento pedido foi testado.
    Se uma verificação falhar, corrija antes de concluir.

41. NUNCA use criar_arquivo novamente para o mesmo arquivo se ele já foi gravado com sucesso!
    Se o pedido pediu para executar ou rodar, chame IMEDIATAMENTE executar_python.
    Se a tarefa já estiver concluída, use a ferramenta finalizar.

==================================================
FERRAMENTAS
==================================================

LISTAR:
{{
  "tipo": "listar_arquivos"
}}

ANALISAR PROJETO:
{{
    "tipo": "analisar_projeto"
}}

LER:
{{
  "tipo": "ler_arquivo",
  "caminho": "arquivo.py"
}}

VERIFICAR:
{{
  "tipo": "verificar_arquivo",
  "caminho": "arquivo.py"
}}

CRIAR:
{{
  "tipo": "criar_arquivo",
  "caminho": "arquivo.py",
  "conteudo": "..."
}}

ALTERAR:
{{
  "tipo": "alterar_arquivo",
  "caminho": "arquivo.py",
  "conteudo": "..."
}}

EXCLUIR:
{{
  "tipo": "excluir_arquivo",
  "caminho": "arquivo.py"
}}

SINTAXE:
{{
  "tipo": "verificar_sintaxe",
  "caminho": "arquivo.py"
}}

PYTHON:
{{
  "tipo": "executar_python",
  "caminho": "arquivo.py",
  "entrada": "...",
  "segundo_plano": false
}}

COMANDO:
{{
  "tipo": "executar",
  "comando": "...",
  "segundo_plano": false
}}

INSTALAR:
{{
  "tipo": "instalar_dependencia",
  "pacote": "..."
}}

PROCESSO:
{{
  "tipo": "encerrar_processo",
  "alvo": "PID"
}}

STATUS DE PROCESSOS:
{{
    "tipo": "verificar_processos"
}}

PESQUISA WEB:
{{
  "tipo": "pesquisar_web",
  "consulta": "..."
}}

DOCUMENTAÇÃO:
{{
  "tipo": "buscar_documentacao",
  "consulta": "..."
}}

URL:
{{
  "tipo": "baixar_url",
  "url": "https://..."
}}

ABRIR APLICAÇÃO:
{{
  "tipo": "abrir_aplicacao",
  "caminho": "..."
}}

RESPOSTA:
{{
  "tipo": "responder",
  "resposta": "..."
}}

==================================================
IMPORTANTE
==================================================

Se não souber como fazer algo:

PESQUISE.

Depois:

APRENDA.

Depois:

PROGRAME.

Depois:

TESTE.

Se der erro:

ANALISE.

CORRIJA.

TESTE NOVAMENTE.

Continue até concluir ou até existir
uma limitação real que não possa ser
resolvida pelas ferramentas disponíveis.

Retorne somente JSON.
"""


# =========================================================
# DECISÃO
# =========================================================

def consultar_ollama(cliente, mensagens):
    partes = []
    objetivo = ESTADO_TAREFA.get("objetivo", "")
    opcoes = dict(OLLAMA_OPTIONS)

    precisa_codigo = any(
        termo in str(objetivo).lower()
        for termo in (
            "crie", "criar", "gere", "desenvolva", "implemente",
            "programe", "construa", "altere", "modifique", "edite",
        )
    )

    if not pedido_operacional(objetivo) or not precisa_codigo:
        opcoes["num_predict"] = 512

    print(
        f"[OLLAMA] Consultando {MODEL} "
        f"(limite: {TIMEOUT_OLLAMA}s)...",
        flush=True,
    )

    resposta = cliente.chat(
        model=MODEL,
        messages=mensagens,
        format="json",
        options=opcoes,
        keep_alive="10m",
        think=False,
        stream=True,
    )

    for bloco in resposta:
        try:
            conteudo = bloco["message"]["content"]
        except (KeyError, TypeError):
            conteudo = ""

        if conteudo:
            partes.append(str(conteudo))
            print(".", end="", flush=True)

    print()
    return "".join(partes)

def normalizar_acao(dados):
    if not isinstance(dados, dict):
        return None

    tipo = dados.get("tipo") or dados.get("acao") or dados.get("tool") or dados.get("ferramenta")
    if not tipo and ("resposta" in dados or "mensagem" in dados or "texto" in dados):
        tipo = "responder"

    if not tipo:
        return None

    tipo = str(tipo).strip().lower()

    resposta = dados.get("resposta") or dados.get("mensagem") or dados.get("texto") or ""
    caminho = dados.get("caminho") or dados.get("arquivo") or ""
    conteudo = dados.get("conteudo") or dados.get("codigo") or ""
    comando = dados.get("comando") or dados.get("cmd") or ""
    consulta = dados.get("consulta") or dados.get("query") or dados.get("busca") or ""
    pacote = dados.get("pacote") or dados.get("dependencia") or ""
    alvo = dados.get("alvo") or dados.get("pid") or ""

    acao_normalizada = {"tipo": tipo}
    if resposta:
        acao_normalizada["resposta"] = resposta
    if caminho:
        acao_normalizada["caminho"] = caminho
    if conteudo:
        acao_normalizada["conteudo"] = conteudo
    if comando:
        acao_normalizada["comando"] = comando
    if consulta:
        acao_normalizada["consulta"] = consulta
    if pacote:
        acao_normalizada["pacote"] = pacote
    if alvo:
        acao_normalizada["alvo"] = alvo

    for k, v in dados.items():
        if k not in acao_normalizada:
            acao_normalizada[k] = v

    return acao_normalizada


def decidir_acao(
    prompt,
    mapa,
    historico,
):

    global MODEL

    if ollama is None:
        return {
            "tipo": "responder",
            "resposta": (
                "A biblioteca ollama não está "
                "instalada neste ambiente."
            ),
        }

    instrucoes = construir_prompt(
        prompt,
        mapa,
        historico,
    )

    mensagens = [
        {
            "role": "system",
            "content": instrucoes,
        },
        {
            "role": "user",
            "content": prompt,
        },
    ]

    try:

        cliente = ollama.Client(
            timeout=TIMEOUT_OLLAMA
        )

        texto = consultar_ollama(cliente, mensagens)

        acao_bruta = limpar_json_modelo(texto)
        acao = normalizar_acao(acao_bruta)

        if (
            acao
            and str(acao.get("tipo", "")).lower()
            in (
                FERRAMENTAS
                | {
                    "responder",
                    "finalizar",
                }
            )
        ):
            return acao

        mensagens.append(
            {
                "role": "assistant",
                "content": texto,
            }
        )

        mensagens.append(
            {
                "role": "user",
                "content": (
                    "Sua resposta não foi "
                    "um JSON válido com "
                    "uma ferramenta permitida. "
                    "Retorne SOMENTE JSON válido."
                ),
            }
        )

        texto2 = consultar_ollama(cliente, mensagens)

        acao_bruta2 = limpar_json_modelo(texto2)
        acao2 = normalizar_acao(acao_bruta2)

        if (
            acao2
            and str(acao2.get("tipo", "")).lower()
            in (
                FERRAMENTAS
                | {
                    "responder",
                    "finalizar",
                }
            )
        ):
            return acao2

        # Fallback gracioso: se o modelo respondeu com texto útil em vez de JSON puro
        texto_util = texto2.strip() if texto2 and len(texto2.strip()) > 10 else texto.strip()
        if texto_util:
            return {
                "tipo": "responder",
                "resposta": texto_util
            }

        return {
            "tipo": "responder",
            "resposta": (
                "Não consegui interpretar "
                "a decisão do modelo."
            ),
        }

    except Exception as erro:

        mensagem_erro = str(erro).lower()

        if (
            MODEL == MODEL_RAPIDO
            and "not found" in mensagem_erro
        ):
            MODEL = MODEL_FALLBACK
            return decidir_acao(
                prompt,
                mapa,
                historico,
            )

        if (
            "timed out" in mensagem_erro
            or "timeout" in mensagem_erro
        ):
            if MODEL != "qwen2.5-coder:1.5b":
                print(
                    "[OLLAMA] Timeout no modelo "
                    f"{MODEL}. Tentando com o "
                    "modelo menor...",
                    flush=True,
                )
                MODEL = "qwen2.5-coder:1.5b"
                return decidir_acao(
                    prompt,
                    mapa,
                    historico,
                )

        return {
            "tipo": "responder",
            "resposta": (
                "Erro ao consultar Ollama: "
                f"{erro}"
            ),
        }


# =========================================================
# EXECUTOR
# =========================================================

def executar_acao(acao):

    tipo = str(
        acao.get(
            "tipo",
            "",
        )
    ).strip().lower()

    if tipo == "listar_arquivos":
        return listar_arquivos()

    if tipo == "analisar_projeto":
        return analisar_projeto()

    if tipo == "ler_arquivo":
        return ler_arquivo(
            acao.get("caminho")
        )

    if tipo == "verificar_arquivo":
        return verificar_arquivo(
            acao.get("caminho")
        )

    if tipo == "criar_arquivo":
        return escrever_arquivo(
            acao.get("caminho"),
            acao.get("conteudo"),
        )

    if tipo == "alterar_arquivo":
        return alterar_arquivo(
            acao.get("caminho"),
            acao.get("conteudo"),
        )

    if tipo == "excluir_arquivo":
        return excluir_arquivo(
            acao.get("caminho")
        )

    if tipo == "verificar_sintaxe":

        arquivo = obter_caminho_seguro(
            acao.get("caminho")
        )

        if arquivo is None:
            return (
                False,
                "ERRO: caminho inválido.",
            )

        return verificar_sintaxe_python(
            arquivo
        )

    if tipo == "executar_python":

        try:
            timeout = int(
                acao.get(
                    "timeout",
                    TIMEOUT_PYTHON,
                )
            )
        except Exception:
            timeout = TIMEOUT_PYTHON

        return executar_python(
            acao.get("caminho"),
            acao.get("entrada"),
            timeout,
            bool(
                acao.get(
                    "segundo_plano",
                    False,
                )
            ),
        )

    if tipo == "executar":

        comando = str(
            acao.get(
                "comando",
                "",
            )
        )

        segundo_plano = bool(
            acao.get(
                "segundo_plano",
                False,
            )
        )

        if segundo_plano:

            try:

                processo_log = subprocess.DEVNULL

                processo = subprocess.Popen(
                    comando,
                    cwd=PASTA_PROJETO,
                    shell=True,
                    stdin=subprocess.DEVNULL,
                    stdout=processo_log,
                    stderr=subprocess.STDOUT,
                    text=True,
                    encoding="utf-8",
                    errors="replace",
                )

                chave = (
                    f"cmd:{processo.pid}"
                )

                PROCESSOS_AGENTE[chave] = {
                    "processo": processo,
                    "arquivo": chave,
                    "inicio":
                        datetime.now().isoformat(),
                }

                return (
                    True,
                    (
                        "Comando iniciado "
                        "em segundo plano.\n"
                        f"PID: {processo.pid}\n"
                        f"Comando: {comando}"
                    ),
                )

            except Exception as erro:

                return (
                    False,
                    (
                        "ERRO ao iniciar "
                        f"processo: {erro}"
                    ),
                )

        try:
            timeout = int(
                acao.get(
                    "timeout",
                    TIMEOUT_COMANDO,
                )
            )
        except Exception:
            timeout = TIMEOUT_COMANDO

        return executar_comando(
            comando,
            timeout,
        )

    if tipo == "instalar_dependencia":
        return instalar_dependencia(
            acao.get("pacote")
        )

    if tipo == "encerrar_processo":
        return encerrar_processo(
            acao.get("alvo")
        )

    if tipo == "verificar_processos":
        return verificar_processos()

    if tipo == "pesquisar_web":
        return pesquisar_web(
            acao.get("consulta")
        )

    if tipo == "buscar_documentacao":
        return buscar_documentacao(
            acao.get("consulta")
        )

    if tipo == "baixar_url":
        return baixar_url(
            acao.get("url")
        )

    if tipo == "abrir_aplicacao":
        return abrir_aplicacao(
            acao.get("caminho")
        )

    if tipo in {
        "responder",
        "finalizar",
    }:
        return (
            True,
            str(
                acao.get(
                    "resposta",
                    "",
                )
            ),
        )

    return (
        False,
        (
            "ERRO: ferramenta desconhecida: "
            f"{tipo}"
        ),
    )


# =========================================================
# CONTROLE DE REPETIÇÃO
# =========================================================

def assinatura_acao(acao):

    tipo = str(
        acao.get(
            "tipo",
            "",
        )
    ).lower()

    partes = [
        tipo,
        str(
            acao.get("caminho")
            or acao.get("comando")
            or acao.get("consulta")
            or acao.get("pacote")
            or ""
        ),
    ]

    if tipo in {
        "criar_arquivo",
        "alterar_arquivo",
    }:

        partes.append(
            str(
                hash(
                    str(
                        acao.get(
                            "conteudo",
                            "",
                        )
                    )
                )
            )
        )

    if tipo == "executar_python":

        partes.append(
            str(
                acao.get(
                    "entrada",
                    "",
                )
            )
        )

        partes.append(
            str(
                acao.get(
                    "segundo_plano",
                    False,
                )
            )
        )

    return tuple(partes)


def acao_repetida_sem_progresso(
    acao
):
    assinatura = assinatura_acao(
        acao
    )

    recentes = [
        assinatura_acao(item)
        for item in HISTORICO_ACOES[-4:]
    ]

    # Permite repetir após erro,
    # mas impede três repetições
    # consecutivas sem mudança.

    return (
        recentes.count(
            assinatura
        )
        >= 3
    )


# =========================================================
# FINALIZAÇÃO
# =========================================================

def pode_finalizar(
    prompt,
    historico,
):

    texto = str(
        prompt
    ).lower()

    if not pedido_operacional(
        prompt
    ):
        return True

    sucessos = [item for item in historico if item.get("sucesso")]
    tipos = {item.get("tipo") for item in sucessos}

    exige_criacao = any(
        termo in texto
        for termo in (
            "crie", "criar", "desenvolva", "implemente",
            "programe", "construa", "arquivo", "projeto",
        )
    )
    exige_execucao = any(
        termo in texto
        for termo in ("execute", "executar", "rode", "rodar", "teste")
    )
    exige_persistencia = any(
        termo in texto
        for termo in (
            "visual", "gráfica", "grafica", "gui", "janela", "calculadora",
            "servidor", "api", "backend", "flask", "fastapi",
            "node", "express", "frontend", "dashboard",
        )
    )

    criou = bool(tipos & {"criar_arquivo", "alterar_arquivo"})
    executou = bool(tipos & {"executar_python", "executar"})
    processo_ativo = any(
        item.get("tipo") == "verificar_processos"
        and item.get("sucesso")
        and "ativo" in str(item.get("resultado", "")).lower()
        for item in historico
    )

    if not sucessos:
        return False
    if exige_criacao and not criou:
        return False
    if exige_execucao and not executou:
        return False
    if exige_persistencia and not processo_ativo:
        return False

    return True


# =========================================================
# EXECUÇÃO AUTÔNOMA
# =========================================================

def executar_pedido_automatico(
    prompt
):

    global HISTORICO_ACOES
    global HISTORICO_REAL
    global ESTADO_TAREFA

    prompt = str(
        prompt
    ).strip()

    if not prompt:
        return "Pedido vazio."

    HISTORICO_ACOES = []
    HISTORICO_REAL = []
    ESTADO_TAREFA = novo_estado_tarefa(prompt)

    # -----------------------------------------------------
    # CONVERSA
    # -----------------------------------------------------

    if not pedido_operacional(
        prompt
    ):

        mapa_ok, mapa = (
            mapear_projeto()
        )

        if not mapa_ok:
            mapa = ""

        acao = decidir_acao(
            prompt,
            mapa,
            [],
        )

        if acao.get(
            "tipo"
        ) in {
            "responder",
            "finalizar",
        }:

            resposta = acao.get(
                "resposta",
                "",
            )

            registrar_memoria(
                (
                    f"Conversação: "
                    f"{prompt}\n"
                    f"{resposta}"
                )
            )

            return resposta

    # -----------------------------------------------------
    # AGENTE
    # -----------------------------------------------------

    for etapa in range(
        1,
        MAX_ETAPAS + 1,
    ):

        mapa_ok, mapa = (
            mapear_projeto()
        )

        if not mapa_ok:
            mapa = ""

        acao = decidir_acao(
            prompt,
            mapa,
            HISTORICO_REAL,
        )

        if not isinstance(
            acao,
            dict,
        ):
            return (
                "O modelo não retornou "
                "uma ação válida."
            )

        tipo = str(
            acao.get(
                "tipo",
                "",
            )
        ).strip().lower()

        print()
        print(
            f"[ETAPA {etapa}/{MAX_ETAPAS}]"
        )

        print(
            "[AÇÃO]",
            json.dumps(
                acao,
                ensure_ascii=False,
            ),
        )

        # -------------------------------------------------
        # FINALIZAR
        # -------------------------------------------------

        if tipo in {
            "responder",
            "finalizar",
        }:

            resposta = str(
                acao.get(
                    "resposta",
                    "",
                )
            )

            if (
                pedido_operacional(prompt)
                and resposta.lower().startswith(
                    "erro ao consultar ollama:"
                )
            ):
                ESTADO_TAREFA["erros"].append(resposta)
                ESTADO_TAREFA["concluido"] = False
                print("[FALHA]", resposta)
                return (
                    "A tarefa não foi executada porque o Ollama não "
                    "respondeu dentro do limite. Tente novamente ou "
                    "use uma GPU/modelo menor."
                )

            if pedido_operacional(prompt) and not pode_finalizar(prompt, HISTORICO_REAL):
                HISTORICO_ACOES.append(acao)
                ESTADO_TAREFA["respostas_rejeitadas"] += 1
                resultado = (
                    "Conclusão prematura rejeitada: esta tarefa operacional "
                    "ainda exige ferramentas e evidências reais."
                )
                HISTORICO_REAL.append(
                    {
                        "etapa": etapa,
                        "tipo": "responder_rejeitado",
                        "sucesso": False,
                        "resultado": resultado,
                        "acao": acao,
                    }
                )
                registrar_evidencia("responder_rejeitado", resultado, False)
                print("[BLOQUEIO]", resultado)

                if ESTADO_TAREFA["respostas_rejeitadas"] >= 3:
                    return (
                        "Não foi possível obter uma ação executável do modelo "
                        "após três tentativas. Nenhuma conclusão foi declarada."
                    )

                continue

            registrar_memoria(
                (
                    f"Pedido: {prompt}\n"
                    f"Resposta: {resposta}"
                )
            )

            if pedido_operacional(prompt):
                registrar_aprendizado(prompt, resposta)

            return resposta

        # -------------------------------------------------
        # LOOP
        # -------------------------------------------------

        if acao_repetida_sem_progresso(
            acao
        ):

            print(
                "[BLOQUEIO] "
                "A mesma ação foi "
                "repetida sem progresso."
            )

            resultado = (
                "Ação repetida três vezes "
                "sem progresso. "
                "É necessário mudar "
                "a estratégia."
            )

            HISTORICO_REAL.append(
                {
                    "etapa": etapa,
                    "tipo":
                        "loop_bloqueado",
                    "sucesso": False,
                    "resultado": resultado,
                    "acao": acao,
                }
            )

            HISTORICO_ACOES.append(
                acao
            )

            continue

        # -------------------------------------------------
        # REGISTRAR
        # -------------------------------------------------

        HISTORICO_ACOES.append(
            acao
        )

        # -------------------------------------------------
        # EXECUTAR
        # -------------------------------------------------

        sucesso, resultado = (
            executar_acao(
                acao
            )
        )

        resultado = truncar_texto(
            resultado,
            MAX_RESULTADO_FERRAMENTA,
        )

        print()
        print(
            "[RESULTADO]"
        )
        print(
            resultado
        )

        registro = {
            "etapa": etapa,
            "tipo": tipo,
            "sucesso": sucesso,
            "resultado": resultado,
            "acao": acao,
            "data":
                datetime.now().isoformat(),
        }

        HISTORICO_REAL.append(
            registro
        )
        ESTADO_TAREFA["acoes"].append(acao)
        registrar_evidencia(tipo, resultado, sucesso)

        if not sucesso:
            ESTADO_TAREFA["erros"].append(resultado)

        if tipo in {"criar_arquivo", "alterar_arquivo"} and sucesso:
            ESTADO_TAREFA["arquivos"].append(acao.get("caminho"))

        if tipo == "instalar_dependencia" and sucesso:
            ESTADO_TAREFA["dependencias"].append(acao.get("pacote"))

        if tipo in {"pesquisar_web", "buscar_documentacao", "baixar_url"} and sucesso:
            ESTADO_TAREFA["pesquisas"].append(
                acao.get("consulta") or acao.get("url")
            )

        if tipo == "verificar_processos" and sucesso:
            ESTADO_TAREFA["processos"].append(resultado)

        # -------------------------------------------------
        # APRENDER DA WEB
        # -------------------------------------------------

        if (
            sucesso
            and tipo in {
                "pesquisar_web",
                "buscar_documentacao",
                "baixar_url",
            }
        ):

            assunto = (
                acao.get(
                    "consulta"
                )
                or acao.get(
                    "url"
                )
                or "pesquisa"
            )

            registrar_conhecimento(
                str(assunto),
                resultado,
            )

        # -------------------------------------------------
        # ERRO
        # -------------------------------------------------

        if not sucesso:

            print(
                "[RECUPERAÇÃO] "
                "A ação falhou."
            )

            print(
                "[RECUPERAÇÃO] "
                "O erro será enviado "
                "ao modelo para análise."
            )

            continue

        # -------------------------------------------------
        # SUCESSO
        # -------------------------------------------------

        print(
            "[OK] A ferramenta "
            "executou com sucesso."
        )

    return (
        "O agente atingiu o limite "
        f"de {MAX_ETAPAS} etapas "
        "sem concluir a tarefa."
    )


# =========================================================
# PROJETO
# =========================================================

def escolher_projeto():

    global PASTA_PROJETO

    print()
    print("=" * 60)
    print(
        "       AGENTE PROGRAMADOR AUTÔNOMO"
    )
    print("=" * 60)
    print()

    print(
        f"Pasta do agente: {PASTA_AGENTE}"
    )

    resposta = input(
        (
            "Pasta do projeto "
            "(Enter = pasta do agente): "
        )
    ).strip()

    if not resposta:

        PASTA_PROJETO = (
            PASTA_AGENTE
        )

    else:

        caminho = Path(
            resposta
        ).expanduser()

        if not caminho.is_absolute():
            caminho = (
                PASTA_AGENTE
                / caminho
            )

        caminho = caminho.resolve()

        if (
            caminho.exists()
            and caminho.is_dir()
        ):
            PASTA_PROJETO = caminho

        else:

            print(
                "[AVISO] Projeto inválido."
            )

            print(
                "[INFO] Usando pasta do agente."
            )

            PASTA_PROJETO = (
                PASTA_AGENTE
            )

    pasta_memoria()

    print()
    print(
        f"[PROJETO] {PASTA_PROJETO}"
    )

    return PASTA_PROJETO


# =========================================================
# GIT
# =========================================================

def git_disponivel():

    try:

        resultado = subprocess.run(
            [
                "git",
                "--version",
            ],
            capture_output=True,
            text=True,
            timeout=10,
        )

        return (
            resultado.returncode == 0
        )

    except Exception:
        return False


def inicializar_git():

    if not git_disponivel():
        return

    if (
        PASTA_PROJETO
        / ".git"
    ).exists():
        return

    print(
        "[INFO] Git não inicializado."
    )

    print(
        "[INFO] O agente poderá "
        "inicializá-lo se você pedir."
    )


# =========================================================
# MEMÓRIA
# =========================================================

def mostrar_memoria():

    dados = carregar_memoria()

    historico = dados.get(
        "historico",
        [],
    )

    print()
    print("=" * 60)
    print("MEMÓRIA")
    print("=" * 60)

    if not historico:

        print(
            "Nenhum registro."
        )

        return

    for item in historico[-20:]:

        print()

        print(
            item.get(
                "data",
                "",
            )
        )

        print(
            item.get(
                "texto",
                "",
            )
        )


# =========================================================
# COMANDOS
# =========================================================

def mostrar_ajuda():

    print()
    print("=" * 60)
    print("COMANDOS")
    print("=" * 60)

    print(
        "/sair              - encerra"
    )

    print(
        "/projeto           - mostra projeto"
    )

    print(
        "/mapear            - mapeia projeto"
    )

    print(
        "/memoria           - mostra memória"
    )

    print(
        "/ler arquivo.py    - lê arquivo"
    )

    print(
        "/criar arquivo.py  - cria manualmente"
    )

    print(
        "/executar comando  - executa comando"
    )

    print(
        "/limite número     - altera limite"
    )

    print(
        "/ajuda             - mostra ajuda"
    )


def comando_criar(argumento):

    if not argumento:

        print(
            "Uso: /criar arquivo.py"
        )

        return

    print(
        "Digite o conteúdo."
    )

    print(
        "Finalize com FIM."
    )

    linhas = []

    while True:

        linha = input()

        if linha == "FIM":
            break

        linhas.append(
            linha
        )

    conteudo = "\n".join(
        linhas
    )

    ok, resultado = (
        escrever_arquivo(
            argumento,
            conteudo,
        )
    )

    print()
    print(
        resultado
    )


# =========================================================
# MAIN
# =========================================================

def main():

    global MAX_ETAPAS

    escolher_projeto()

    inicializar_git()

    print()
    print("=" * 60)
    print("AGENTE PRONTO")
    print("=" * 60)

    print(
        f"Modelo: {MODEL}"
    )

    print(
        f"Projeto: {PASTA_PROJETO}"
    )

    print(
        f"Modo execução: {MODO_EXECUCAO}"
    )

    print(
        f"Máximo de etapas: {MAX_ETAPAS}"
    )

    print()
    print(
        "Digite /ajuda para ver os comandos."
    )

    while True:

        try:

            prompt = input(
                "\nVocê > "
            ).strip()

        except KeyboardInterrupt:

            print()
            print(
                "Agente encerrado."
            )

            break

        except EOFError:

            print()
            print(
                "Agente encerrado."
            )

            break

        if not prompt:
            continue

        comando = prompt.lower()

        if comando == "/sair":

            print(
                "Agente encerrado."
            )

            break

        if comando == "/ajuda":

            mostrar_ajuda()

            continue

        if comando == "/projeto":

            print(
                PASTA_PROJETO
            )

            continue

        if comando == "/mapear":

            ok, resultado = (
                mapear_projeto()
            )

            print()
            print(resultado)

            continue

        if comando == "/memoria":

            mostrar_memoria()

            continue

        if comando.startswith(
            "/ler "
        ):

            ok, resultado = (
                ler_arquivo(
                    prompt[5:].strip()
                )
            )

            print()
            print(resultado)

            continue

        if comando.startswith(
            "/criar "
        ):

            comando_criar(
                prompt[7:].strip()
            )

            continue

        if comando.startswith(
            "/executar "
        ):

            ok, resultado = (
                executar_comando(
                    prompt[10:].strip()
                )
            )

            print()
            print(resultado)

            continue

        if comando.startswith(
            "/limite "
        ):

            try:

                valor = int(
                    prompt[8:].strip()
                )

                if valor < 1:
                    raise ValueError

                MAX_ETAPAS = valor

                print(
                    f"[OK] Limite: "
                    f"{MAX_ETAPAS}"
                )

            except Exception:

                print(
                    "Uso: /limite número"
                )

            continue

        try:

            resposta = (
                executar_pedido_automatico(
                    prompt
                )
            )

            print()
            print(
                "Agente > "
                + str(resposta)
            )

        except KeyboardInterrupt:

            print()
            print(
                "[INTERRUPÇÃO] "
                "Operação cancelada."
            )

        except Exception as erro:

            print()
            print(
                "[ERRO FATAL]"
            )

            print(
                str(erro)
            )


# =========================================================
# INICIALIZAÇÃO
# =========================================================

if __name__ == "__main__":
    main()


