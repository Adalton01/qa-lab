
from pathlib import Path
import subprocess
import json
import re
import shutil
from datetime import datetime
from collections import Counter

import ollama


# =========================================================
# CONFIGURAÇÃO
# =========================================================

MODEL = "qwen2.5-coder:7b"

PASTA_AGENTE = Path(__file__).parent.resolve()
PASTA_DESKTOP = Path.home() / "Desktop"

PASTA_PROJETO = None

MAX_ETAPAS = 12

# Limites de segurança/contexto
MAX_ARQUIVO_LEITURA = 120_000
MAX_MAPA = 180_000
MAX_RESULTADO_FERRAMENTA = 100_000

# Arquivos/diretórios que não interessam ao agente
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
}

# Extensões que não devem entrar no contexto textual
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
}

# Arquivos importantes para análise
ARQUIVOS_FUNDAMENTAIS = [
    "README.md",
    "requirements.txt",
    "requirements-dev.txt",
    "pyproject.toml",
    "manage.py",
    "config/settings.py",
    "config/urls.py",
    "base/middleware.py",
    "docs/SEGURANCA_DADOS.md",
    "docs/DESENVOLVIMENTO.md",
    "docs/MANUAL_DESENVOLVEDOR.md",
    "docs/MANUAL_CLIENTE.md",
    "docs/ARQUITETURA_SAAS.md",
    "docs/BACKUP_E_RESTAURACAO.md",
    "docs/AUDITORIA.md",
    "docs/VERSIONAMENTO.md",
]

# =========================================================
# MODO DE OPERAÇÃO
# =========================================================

# False = somente análise.
#
# True = permite alterações quando o usuário
# realmente solicitar uma alteração.
MODO_EXECUCAO = True


# =========================================================
# UTILITÁRIOS
# =========================================================

def truncar_texto(texto, limite):
    """
    Impede que um arquivo ou resultado gigante
    destrua o contexto do modelo.
    """

    if texto is None:
        return ""

    texto = str(texto)

    if len(texto) <= limite:
        return texto

    return (
        texto[:limite]
        + "\n\n"
        "[CONTEÚDO TRUNCADO PELO AGENTE]\n"
        f"[Limite: {limite} caracteres]\n"
    )


def caminho_relativo(caminho):
    try:
        return str(
            Path(caminho).resolve().relative_to(
                PASTA_PROJETO
            )
        )
    except Exception:
        return str(caminho)


def eh_diretorio_ignorado(nome):
    return nome in IGNORAR_DIRETORIOS


def eh_arquivo_ignorado(arquivo):
    if arquivo.suffix.lower() in IGNORAR_EXTENSOES:
        return True

    return False


def arquivo_legivel(arquivo):
    """
    Verifica rapidamente se parece ser um arquivo
    de texto que interessa ao agente.
    """

    if not arquivo.is_file():
        return False

    if eh_arquivo_ignorado(arquivo):
        return False

    try:
        tamanho = arquivo.stat().st_size

        if tamanho > MAX_ARQUIVO_LEITURA:
            return False

    except Exception:
        return False

    return True


# =========================================================
# PROJETOS
# =========================================================

def descobrir_projetos():

    projetos = []

    try:

        for item in sorted(
            PASTA_DESKTOP.iterdir(),
            key=lambda x: x.name.lower()
        ):

            if not item.is_dir():
                continue

            if item.name.lower() in {
                "venv",
                ".venv",
                "__pycache__",
                "node_modules",
            }:
                continue

            projetos.append(item)

    except Exception as erro:

        print(
            f"Erro ao procurar projetos: {erro}"
        )

    return projetos


def escolher_projeto():

    global PASTA_PROJETO

    projetos = descobrir_projetos()

    print()
    print("===================================")
    print("       SELEÇÃO DE PROJETO")
    print("===================================")
    print()

    if projetos:

        for numero, projeto in enumerate(
            projetos,
            start=1
        ):

            print(
                f"{numero} - {projeto.name}"
            )

    else:

        print(
            "Nenhuma pasta de projeto "
            "foi encontrada na Desktop."
        )

    print()
    print("N - Informar outro caminho")
    print()

    while True:

        escolha = input(
            "Escolha o projeto: "
        ).strip()

        if escolha.isdigit():

            numero = int(escolha)

            if 1 <= numero <= len(projetos):

                PASTA_PROJETO = (
                    projetos[numero - 1]
                    .resolve()
                )

                break

            print("Número inválido.")
            continue

        if escolha.lower() in {
            "n",
            "novo"
        }:

            caminho = input(
                "Digite o caminho completo "
                "do projeto: "
            ).strip()

            pasta = (
                Path(caminho)
                .expanduser()
                .resolve()
            )

            if not pasta.exists():

                print(
                    "ERRO: essa pasta não existe."
                )
                continue

            if not pasta.is_dir():

                print(
                    "ERRO: o caminho informado "
                    "não é uma pasta."
                )
                continue

            PASTA_PROJETO = pasta
            break

        print("Escolha inválida.")

    print()
    print("===================================")
    print("       PROJETO SELECIONADO")
    print("===================================")
    print(PASTA_PROJETO)
    print()


# =========================================================
# MEMÓRIA
# =========================================================

def pasta_memoria():

    return (
        PASTA_PROJETO
        / ".agente"
    )


def arquivo_memoria():

    return (
        pasta_memoria()
        / "memoria.md"
    )


def garantir_pasta_agente():

    try:

        pasta_memoria().mkdir(
            parents=True,
            exist_ok=True
        )

        memoria = arquivo_memoria()

        if not memoria.exists():

            memoria.write_text(
                f"""# Memória do Agente

## Projeto

Caminho:
{PASTA_PROJETO}

## Conhecimento

## Descobertas

## Arquitetura

## Dependências

## Segurança

## Histórico

""",
                encoding="utf-8"
            )

        return True

    except Exception:

        return False


def ler_memoria():

    garantir_pasta_agente()

    try:

        return truncar_texto(
            arquivo_memoria().read_text(
                encoding="utf-8"
            ),
            MAX_MAPA
        )

    except Exception as erro:

        return (
            f"ERRO ao ler memória: {erro}"
        )


def adicionar_memoria(texto):

    garantir_pasta_agente()

    try:

        memoria = arquivo_memoria()

        conteudo = memoria.read_text(
            encoding="utf-8"
        )

        texto = texto.strip()

        if not texto:
            return "ERRO: memória vazia."

        # Evita inserir exatamente a mesma informação
        if texto in conteudo:
            return (
                "Informação já existente na memória."
            )

        data = datetime.now().strftime(
            "%d/%m/%Y %H:%M:%S"
        )

        conteudo += (
            "\n\n"
            f"## Registro {data}\n\n"
            + texto
            + "\n"
        )

        # Evita crescimento ilimitado
        conteudo = truncar_texto(
            conteudo,
            250_000
        )

        memoria.write_text(
            conteudo,
            encoding="utf-8"
        )

        return (
            "Memória atualizada com sucesso."
        )

    except Exception as erro:

        return (
            f"ERRO ao atualizar memória: {erro}"
        )


# =========================================================
# SEGURANÇA DE CAMINHOS
# =========================================================

def obter_caminho_seguro(caminho):

    try:

        arquivo = (
            PASTA_PROJETO
            / caminho
        ).resolve()

        if (
            PASTA_PROJETO != arquivo
            and PASTA_PROJETO not in arquivo.parents
        ):

            return None

        return arquivo

    except Exception:

        return None


# =========================================================
# BACKUP
# =========================================================

def criar_backup(caminho):

    arquivo = obter_caminho_seguro(
        caminho
    )

    if arquivo is None:

        return (
            "ERRO: caminho fora do projeto."
        )

    if not arquivo.exists():

        return (
            "Arquivo novo: "
            "backup não necessário."
        )

    try:

        pasta_backup = (
            pasta_memoria()
            / "backups"
            / datetime.now().strftime(
                "%Y%m%d_%H%M%S_%f"
            )
        )

        pasta_backup.mkdir(
            parents=True,
            exist_ok=True
        )

        destino = (
            pasta_backup
            / arquivo.relative_to(
                PASTA_PROJETO
            )
        )

        destino.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        shutil.copy2(
            arquivo,
            destino
        )

        return (
            "Backup criado com sucesso: "
            f"{destino.relative_to(PASTA_PROJETO)}"
        )

    except Exception as erro:

        return (
            f"ERRO ao criar backup: {erro}"
        )


# =========================================================
# LISTAR ESTRUTURA
# =========================================================

def listar_arquivos():

    try:

        linhas = []

        for item in sorted(
            PASTA_PROJETO.rglob("*"),
            key=lambda x: str(x).lower()
        ):

            relativo = item.relative_to(
                PASTA_PROJETO
            )

            partes = relativo.parts

            if any(
                eh_diretorio_ignorado(parte)
                for parte in partes
            ):
                continue

            if item.is_dir():

                linhas.append(
                    f"[PASTA] {relativo}"
                )

            else:

                if eh_arquivo_ignorado(item):
                    continue

                try:
                    tamanho = item.stat().st_size
                except Exception:
                    tamanho = 0

                linhas.append(
                    f"[ARQUIVO] {relativo}"
                    f" ({tamanho} bytes)"
                )

        if not linhas:

            return (
                "O projeto não possui "
                "arquivos visíveis."
            )

        resultado = "\n".join(linhas)

        return truncar_texto(
            resultado,
            MAX_MAPA
        )

    except Exception as erro:

        return (
            f"ERRO ao listar projeto: {erro}"
        )


# =========================================================
# ARQUIVOS
# =========================================================

def ler_arquivo(caminho):

    arquivo = obter_caminho_seguro(
        caminho
    )

    if arquivo is None:

        return (
            "ERRO: acesso fora da pasta "
            "do projeto não permitido."
        )

    if not arquivo.is_file():

        return (
            f"ERRO: arquivo não encontrado: "
            f"{caminho}"
        )

    if eh_arquivo_ignorado(arquivo):

        return (
            "ERRO: arquivo binário/mídia "
            "não deve ser carregado no contexto."
        )

    try:

        tamanho = arquivo.stat().st_size

        if tamanho > MAX_ARQUIVO_LEITURA:

            return (
                "ERRO: arquivo muito grande "
                f"({tamanho} bytes). "
                f"Limite: {MAX_ARQUIVO_LEITURA} bytes."
            )

    except Exception:
        pass

    try:

        conteudo = arquivo.read_text(
            encoding="utf-8"
        )

        return truncar_texto(
            conteudo,
            MAX_ARQUIVO_LEITURA
        )

    except UnicodeDecodeError:

        return (
            "ERRO: o arquivo não é um "
            "arquivo de texto UTF-8."
        )

    except Exception as erro:

        return (
            f"ERRO ao ler arquivo: {erro}"
        )


# =========================================================
# ESCREVER ARQUIVO
# =========================================================

def escrever_arquivo(
    caminho,
    conteudo
):

    if not MODO_EXECUCAO:

        return (
            "ERRO: o agente está em "
            "modo somente análise."
        )

    arquivo = obter_caminho_seguro(
        caminho
    )

    if arquivo is None:

        return (
            "ERRO: acesso fora da pasta "
            "do projeto não permitido."
        )

    try:

        if arquivo.exists():

            backup = criar_backup(
                caminho
            )

            if backup.startswith("ERRO"):

                return backup

        arquivo.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        arquivo.write_text(
            conteudo,
            encoding="utf-8"
        )

        return (
            "Arquivo criado/alterado "
            f"com sucesso: {caminho}"
        )

    except Exception as erro:

        return (
            f"ERRO ao escrever arquivo: "
            f"{erro}"
        )


# =========================================================
# DEPENDÊNCIAS
# =========================================================


def alterar_arquivo(caminho, conteudo):
    """
    Altera completamente o conteúdo de um arquivo existente.
    Cria backup antes da alteração.
    """
    try:
        arquivo = obter_caminho_seguro(caminho)

        if arquivo is None:
            return False, "ERRO: caminho fora do projeto autorizado."

        if not arquivo.exists():
            return False, f"ERRO: arquivo não encontrado: {caminho}"

        if arquivo.is_dir():
            return False, f"ERRO: o caminho é uma pasta: {caminho}"

        backup = criar_backup(arquivo)

        arquivo.write_text(
            conteudo,
            encoding="utf-8"
        )

        return True, (
            f"Arquivo alterado com sucesso: "
            f"{caminho}. Backup: {backup}"
        )

    except Exception as erro:
        return False, f"ERRO ao alterar arquivo: {erro}"


def excluir_arquivo(caminho):
    """
    Exclui um arquivo somente dentro do projeto autorizado.
    Cria backup antes da exclusão.
    """
    try:
        arquivo = obter_caminho_seguro(caminho)

        if arquivo is None:
            return False, "ERRO: caminho fora do projeto autorizado."

        if not arquivo.exists():
            return False, f"ERRO: arquivo não encontrado: {caminho}"

        if arquivo.is_dir():
            return False, (
                "ERRO: exclusão automática de diretórios "
                "não é permitida por esta ferramenta."
            )

        backup = criar_backup(arquivo)

        arquivo.unlink()

        return True, (
            f"Arquivo excluído com sucesso: "
            f"{caminho}. Backup preservado: {backup}"
        )

    except Exception as erro:
        return False, f"ERRO ao excluir arquivo: {erro}"


def localizar_arquivos(termo):
    """
    Procura arquivos pelo nome ou extensão dentro do projeto autorizado.
    """
    try:
        termo = str(termo).strip().lower()

        if not termo:
            return False, "ERRO: termo de busca vazio."

        resultados = []

        for arquivo in PASTA_PROJETO.rglob("*"):

            if not arquivo.is_file():
                continue

            if eh_arquivo_ignorado(arquivo):
                continue

            relativo = caminho_relativo(arquivo).lower()

            if termo in arquivo.name.lower() or termo in relativo:
                resultados.append(
                    caminho_relativo(arquivo)
                )

        if not resultados:
            return True, "Nenhum arquivo encontrado."

        resultados.sort()

        return True, "\n".join(resultados[:200])

    except Exception as erro:
        return False, f"ERRO ao localizar arquivos: {erro}"


def verificar_arquivo(caminho):
    """
    Confirma no disco o estado atual de um arquivo.
    """
    try:
        arquivo = obter_caminho_seguro(caminho)

        if arquivo is None:
            return False, "ERRO: caminho fora do projeto autorizado."

        if not arquivo.exists():
            return True, f"Arquivo não existe: {caminho}"

        if arquivo.is_dir():
            return True, f"Caminho é um diretório: {caminho}"

        estat = arquivo.stat()

        return True, (
            f"Arquivo existe: {caminho}\n"
            f"Tamanho: {estat.st_size} bytes\n"
            f"Modificado: {estat.st_mtime}"
        )

    except Exception as erro:
        return False, f"ERRO ao verificar arquivo: {erro}"

def localizar_requirements():

    candidatos = [

        PASTA_PROJETO
        / "requirements.txt",

        PASTA_PROJETO
        / "requirements-dev.txt",

        PASTA_PROJETO
        / "pyproject.toml"
    ]

    for arquivo in candidatos:

        if arquivo.is_file():
            return arquivo

    return None


def verificar_dependencia(pacote):

    if not pacote:

        return (
            "ERRO: pacote não informado."
        )

    if not re.fullmatch(
        r"[A-Za-z0-9_.-]+",
        pacote
    ):

        return (
            "ERRO: nome de pacote inválido."
        )

    requirements = (
        localizar_requirements()
    )

    try:

        resultado = subprocess.run(
            [
                "python",
                "-m",
                "pip",
                "show",
                pacote
            ],
            cwd=PASTA_PROJETO,
            capture_output=True,
            text=True,
            timeout=30
        )

        instalada = (
            resultado.returncode == 0
        )

        registrada = False

        if (
            requirements
            and requirements.name.endswith(".txt")
        ):

            texto = requirements.read_text(
                encoding="utf-8",
                errors="ignore"
            )

            padrao = re.compile(
                rf"^\s*{re.escape(pacote)}"
                rf"(?:[<>=!~].*)?$",
                re.IGNORECASE
                | re.MULTILINE
            )

            registrada = bool(
                padrao.search(texto)
            )

        return (
            f"DEPENDÊNCIA: {pacote}\n"
            f"Instalada: "
            f"{'SIM' if instalada else 'NÃO'}\n"
            f"Registrada em requirements: "
            f"{'SIM' if registrada else 'NÃO'}"
        )

    except Exception as erro:

        return (
            f"ERRO ao verificar "
            f"dependência: {erro}"
        )


def instalar_dependencia(pacote):

    if not MODO_EXECUCAO:

        return (
            "ERRO: instalação bloqueada. "
            "O agente está em modo somente análise."
        )

    if not pacote:

        return (
            "ERRO: pacote não informado."
        )

    if not re.fullmatch(
        r"[A-Za-z0-9_.-]+",
        pacote
    ):

        return (
            "ERRO: nome de pacote inválido."
        )

    verificacao = verificar_dependencia(
        pacote
    )

    if "Instalada: SIM" in verificacao:

        return (
            "A biblioteca já está instalada.\n\n"
            + verificacao
        )

    requirements = (
        PASTA_PROJETO
        / "requirements.txt"
    )

    try:

        print()
        print(
            f"Instalando dependência: {pacote}"
        )

        processo = subprocess.run(
            [
                "python",
                "-m",
                "pip",
                "install",
                pacote
            ],
            cwd=PASTA_PROJETO,
            capture_output=True,
            text=True,
            timeout=300
        )

        saida = processo.stdout.strip()
        erro = processo.stderr.strip()

        if processo.returncode != 0:

            return (
                f"ERRO: instalação de "
                f"{pacote} falhou.\n\n"
                f"{erro or saida}"
            )

        if requirements.exists():

            texto = requirements.read_text(
                encoding="utf-8",
                errors="ignore"
            )

            linhas = texto.splitlines()

            existe = any(
                linha.strip()
                .lower()
                .startswith(
                    pacote.lower()
                )
                for linha in linhas
            )

            if not existe:

                backup = criar_backup(
                    "requirements.txt"
                )

                if backup.startswith("ERRO"):

                    return (
                        "Biblioteca instalada, "
                        "mas não foi possível "
                        "criar backup."
                    )

                with requirements.open(
                    "a",
                    encoding="utf-8"
                ) as arquivo:

                    arquivo.write(
                        f"\n{pacote}\n"
                    )

        return (
            "Dependência instalada com "
            f"sucesso: {pacote}\n\n"
            f"{saida}"
        )

    except subprocess.TimeoutExpired:

        return (
            "ERRO: instalação ultrapassou "
            "5 minutos."
        )

    except Exception as erro:

        return (
            f"ERRO ao instalar dependência: "
            f"{erro}"
        )


# =========================================================
# COMANDOS PERMITIDOS
# =========================================================

COMANDOS_PERMITIDOS = {
    "python",
    "python.exe",
    "pip",
    "pip.exe",
    "git",
}


def comando_e_seguro(comando):

    try:
        partes = comando.strip().split()
    except Exception:
        partes = []

    if not partes:

        return (
            False,
            "ERRO: comando vazio."
        )

    programa = Path(
        partes[0]
    ).name.lower()

    if programa not in COMANDOS_PERMITIDOS:

        return (
            False,
            (
                f"ERRO: o comando "
                f"'{partes[0]}' "
                "não está autorizado."
            )
        )

    return (
        True,
        partes
    )


# =========================================================
# EXECUÇÃO
# =========================================================

def executar_comando(comando):

    if not MODO_EXECUCAO:

        return (
            "ERRO: execução bloqueada. "
            "O agente está em modo somente análise."
        )

    permitido, resultado = (
        comando_e_seguro(comando)
    )

    if not permitido:
        return resultado

    try:

        processo = subprocess.run(
            resultado,
            cwd=PASTA_PROJETO,
            capture_output=True,
            text=True,
            timeout=60
        )

        saida = processo.stdout.strip()
        erro = processo.stderr.strip()

        resposta = (
            "Código de saída: "
            f"{processo.returncode}\n"
        )

        if saida:

            resposta += (
                "\nSAÍDA:\n"
                + saida
            )

        if erro:

            resposta += (
                "\n\nERRO:\n"
                + erro
            )

        return truncar_texto(
            resposta,
            MAX_RESULTADO_FERRAMENTA
        )

    except subprocess.TimeoutExpired:

        return (
            "ERRO: o comando ultrapassou "
            "60 segundos."
        )

    except Exception as erro:

        return (
            f"ERRO ao executar comando: "
            f"{erro}"
        )


def executar_comando_interativo(comando):

    if not MODO_EXECUCAO:

        return (
            "ERRO: execução bloqueada. "
            "O agente está em modo somente análise."
        )

    permitido, resultado = (
        comando_e_seguro(comando)
    )

    if not permitido:
        return resultado

    print()
    print("===================================")
    print("       EXECUÇÃO INTERATIVA")
    print("===================================")
    print(f"Projeto: {PASTA_PROJETO}")
    print()

    try:

        processo = subprocess.run(
            resultado,
            cwd=PASTA_PROJETO
        )

        print()
        print("--- FIM DO PROGRAMA ---")

        return (
            "Programa executado "
            "interativamente.\n"
            "Código de saída: "
            f"{processo.returncode}"
        )

    except Exception as erro:

        return (
            f"ERRO na execução "
            f"interativa: {erro}"
        )


# =========================================================
# MAPA DO PROJETO
# =========================================================

def encontrar_arquivos_fundamentais():

    encontrados = []

    try:

        for arquivo in sorted(
            PASTA_PROJETO.rglob('*'),
            key=lambda x: str(x).lower()
        ):

            if not arquivo.is_file():
                continue

            relativo = arquivo.relative_to(
                PASTA_PROJETO
            )

            if any(
                eh_diretorio_ignorado(parte)
                for parte in relativo.parts
            ):
                continue

            if not arquivo_legivel(arquivo):
                continue

            if arquivo.suffix.lower() in {'.bak', '.tmp', '.temp'}:
                continue

            encontrados.append(
                str(relativo)
            )

    except Exception:
        return []

    return encontrados


def mapear_projeto():

    resultado = []

    resultado.append(
        "# MAPA ESTRUTURAL DO PROJETO\n"
    )

    resultado.append(
        f"Projeto: {PASTA_PROJETO}\n"
    )

    estrutura = listar_arquivos()

    resultado.append(
        "## Estrutura\n\n"
        + estrutura
    )

    encontrados = encontrar_arquivos_fundamentais()

    resultado.append(
        "\n\n## Arquivos fundamentais encontrados\n"
    )

    for caminho in encontrados:

        resultado.append(
            f"- {caminho}"
        )

    resumo = "\n".join(resultado)

    resumo = truncar_texto(
        resumo,
        MAX_MAPA
    )

    # NÃO grava o mapa inteiro repetidamente.
    # Salva apenas um resumo controlado.
    try:

        garantir_pasta_agente()

        memoria = arquivo_memoria()

        atual = (
            memoria.read_text(
                encoding="utf-8"
            )
            if memoria.exists()
            else ""
        )

        marcador_inicio = (
            "## MAPA AUTOMÁTICO DO PROJETO"
        )

        if marcador_inicio in atual:

            atual = atual.split(
                marcador_inicio
            )[0].rstrip()

        mapa_memoria = (
            f"\n\n"
            f"{marcador_inicio}\n\n"
            f"Projeto: {PASTA_PROJETO}\n\n"
            f"Arquivos fundamentais:\n"
            + "\n".join(
                f"- {x}"
                for x in encontrados
            )
            + "\n"
        )

        memoria.write_text(
            atual + mapa_memoria,
            encoding="utf-8"
        )

    except Exception as erro:

        return (
            "MAPEAMENTO CONCLUÍDO, "
            "mas houve erro ao salvar "
            f"a memória: {erro}\n\n"
            + resumo
        )

    return (
        "MAPEAMENTO DO PROJETO "
        "CONCLUÍDO.\n\n"
        "Arquivos relevantes encontrados: "
        f"{len(encontrados)}\n\n"
        + resumo
    )


# =========================================================
# OLLAMA
# =========================================================

def consultar_auditor(mensagens):

    resposta = ollama.chat(
        model=MODEL,
        messages=mensagens
    )

    return resposta.message.content.strip()


def consultar_modelo(mensagens):

    resposta = ollama.chat(
        model=MODEL,
        messages=mensagens
    )

    return (
        resposta.message.content.strip()
    )


# =========================================================
# DECISÃO DO AGENTE
# =========================================================

def construir_instrucoes(
    prompt,
    contexto="",
    historico="",
    ferramentas_executadas=None
):

    if ferramentas_executadas is None:
        ferramentas_executadas = []

        ferramentas = """
FERRAMENTAS DISPONÍVEIS:

1. mapear_projeto
   Mapeia a estrutura do projeto autorizado.

   Não possui parâmetros obrigatórios.

   Exemplo:
   {
     "acao": "mapear_projeto"
   }

2. listar_arquivos
   Lista arquivos relevantes do projeto.

   Não possui parâmetros obrigatórios.

   Exemplo:
   {
     "acao": "listar_arquivos"
   }

3. ler_arquivo
   Lê o conteúdo de um arquivo.

   Parâmetro obrigatório:
   caminho

   Exemplo:
   {
     "acao": "ler_arquivo",
     "caminho": "arquivo.py"
   }

4. localizar_arquivos
   Procura arquivos pelo nome ou caminho.

   Parâmetro obrigatório:
   termo

   Exemplo:
   {
     "acao": "localizar_arquivos",
     "termo": "login"
   }

5. criar_arquivo
   Cria um novo arquivo.

   Parâmetros obrigatórios:
   caminho
   conteudo

   Exemplo:
   {
     "acao": "criar_arquivo",
     "caminho": "arquivo.py",
     "conteudo": "print('Olá')"
   }

6. alterar_arquivo
   Substitui o conteúdo de um arquivo existente.

   Parâmetros obrigatórios:
   caminho
   conteudo

   Exemplo:
   {
     "acao": "alterar_arquivo",
     "caminho": "arquivo.py",
     "conteudo": "novo conteúdo"
   }

7. excluir_arquivo
   Exclui um arquivo solicitado pelo usuário.

   Parâmetro obrigatório:
   caminho

   Exemplo:
   {
     "acao": "excluir_arquivo",
     "caminho": "arquivo.py"
   }

8. verificar_arquivo
   Confirma o estado real de um arquivo no disco.

   Parâmetro obrigatório:
   caminho

   Exemplo:
   {
     "acao": "verificar_arquivo",
     "caminho": "arquivo.py"
   }

9. executar
   Executa um comando permitido dentro do projeto.

   Parâmetro obrigatório:
   comando

   Exemplo:
   {
     "acao": "executar",
     "comando": "python arquivo.py"
   }

10. executar_interativo
    Executa um comando que precisa de interação.

    Parâmetro obrigatório:
    comando

    Exemplo:
    {
      "acao": "executar_interativo",
      "comando": "..."
    }

11. executar_python
    Executa um arquivo Python existente.

    Parâmetro obrigatório:
    arquivo

    Exemplo:
    {
      "acao": "executar_python",
      "arquivo": "arquivo.py"
    }

12. verificar_dependencia
    Verifica se uma dependência Python está instalada.

    Parâmetro obrigatório:
    pacote

    Exemplo:
    {
      "acao": "verificar_dependencia",
      "pacote": "requests"
    }

13. instalar_dependencia
    Instala uma dependência Python quando ela for realmente necessária.

    Parâmetro obrigatório:
    pacote

    Exemplo:
    {
      "acao": "instalar_dependencia",
      "pacote": "requests"
    }

14. salvar_memoria
    Salva uma informação útil na memória do agente.

    Parâmetro obrigatório:
    conteudo

    Exemplo:
    {
      "acao": "salvar_memoria",
      "conteudo": "O projeto utiliza Python 3.12."
    }

15. responder
    Responde diretamente ao usuário.

    Parâmetro obrigatório:
    mensagem

    Exemplo:
    {
      "acao": "responder",
      "mensagem": "A tarefa foi concluída."
    }

16. finalizar
    Finaliza uma tarefa realmente concluída e validada.

    Parâmetro obrigatório:
    mensagem

    Exemplo:
    {
      "acao": "finalizar",
      "mensagem": "Relógio digital criado, executado e testado com sucesso."
    }
"""


    regras = """
REGRAS FUNDAMENTAIS DO AGENTE:

Você é um AGENTE PROGRAMADOR AUTÔNOMO LOCAL.

Você não deve agir como um chatbot que simplesmente responde.

Quando o usuário pedir uma tarefa relacionada ao projeto:

1. ENTENDA o pedido.
2. Determine o objetivo.
3. Planeje os passos necessários.
4. Escolha uma ferramenta apropriada.
5. Execute a ferramenta.
6. Analise o resultado.
7. Decida a próxima ação.
8. Continue trabalhando enquanto houver trabalho pendente.
9. Execute testes ou verificações quando forem relevantes.
10. Se encontrar erro, investigue e tente corrigir.
11. Depois da correção, teste novamente.
12. Só finalize quando houver evidência suficiente de conclusão.

NÃO escolha "responder" apenas porque você já sabe o que gostaria de dizer.

Se a tarefa exige investigação, arquivo, código, execução ou alteração, USE FERRAMENTAS.

Exemplo:

Usuário:
"Corrija o erro de login."

Resposta correta do agente:

mapear_projeto
→ localizar arquivos relacionados a login
→ ler arquivos relevantes
→ analisar
→ alterar código
→ executar teste
→ analisar resultado
→ corrigir se necessário
→ testar novamente
→ finalizar

Resposta INCORRETA:

responder imediatamente dizendo que o login foi corrigido.

IMPORTANTE:

Nunca afirme que criou, alterou, excluiu ou corrigiu algo sem verificar o resultado real.

Nunca diga que executou um teste sem realmente executar.

Nunca diga que um arquivo existe sem verificar.

Nunca considere uma tarefa concluída somente porque o modelo acredita que terminou.

PERGUNTAS CONVERSACIONAIS:

Se o usuário estiver apenas conversando, fazendo uma pergunta conceitual ou pedindo uma explicação que não exige acesso ao projeto, "responder" pode ser utilizado diretamente.

AUTONOMIA:

Uma tarefa pode exigir várias ferramentas consecutivas.

Não pare depois da primeira ferramenta.

O resultado de uma ferramenta deve entrar no contexto da próxima decisão.

ERROS:

Se uma ferramenta retornar erro:

→ leia o erro
→ determine a causa provável
→ escolha outra ação
→ tente novamente quando fizer sentido.

LIMITES:

Não fique repetindo indefinidamente a mesma ação.

Se uma ação falhar várias vezes sem progresso, mude a estratégia ou informe o problema.

SEGURANÇA:

Trabalhe somente dentro do projeto autorizado.

Não invente caminhos.

Não invente resultados.

Não invente ferramentas.

Use somente as ações declaradas neste prompt.

FORMATO DA DECISÃO:

Retorne SOMENTE JSON válido.

Formato:

{
  "acao": "nome_da_acao",
  "caminho": "caminho quando necessário",
  "conteudo": "conteudo quando necessário",
  "termo": "termo quando necessário",
  "comando": "comando quando necessário",
  "mensagem": "mensagem quando necessário"
}

Escolha apenas uma ação por vez.

Depois que a ferramenta retornar o resultado, uma nova decisão será solicitada.
"""

    contexto_historico = historico[-8000:] if historico else "Nenhum histórico disponível."

    executadas = (
        "\n".join(
            str(x)
            for x in ferramentas_executadas[-10:]
        )
        if ferramentas_executadas
        else "Nenhuma ferramenta executada ainda."
    )

    return f"""
{regras}

{ferramentas}

PEDIDO ORIGINAL DO USUÁRIO:
{prompt}

CONTEXTO ATUAL DO PROJETO:
{contexto}

HISTÓRICO RECENTE:
{contexto_historico}

FERRAMENTAS JÁ EXECUTADAS:
{executadas}

AGORA DECIDA A PRÓXIMA AÇÃO.

Não responda prematuramente.

Se ainda existir trabalho necessário para cumprir o pedido,
escolha uma ferramenta.

Se a tarefa estiver realmente concluída e validada,
use finalizar.

Se for apenas uma conversa ou explicação sem necessidade
de ferramentas, use responder.
"""

def limpar_json_modelo(texto):

    texto = texto.strip()

    if texto.startswith("```"):

        linhas = texto.splitlines()

        if linhas:
            linhas = linhas[1:]

        if (
            linhas
            and linhas[-1].strip() == "```"
        ):
            linhas = linhas[:-1]

        texto = "\n".join(linhas).strip()

    try:
        json.loads(texto)
        return texto
    except Exception:
        pass

    inicio = texto.find("{")
    fim = texto.rfind("}")

    if inicio != -1 and fim > inicio:

        candidato = texto[inicio:fim + 1].strip()

        try:
            json.loads(candidato)
            return candidato
        except Exception:
            pass

    return texto


def decidir_acao(
    mensagens,
    somente_analise=False
):

    instrucoes = construir_instrucoes(
        somente_analise
    )

    mensagens_completas = [
        {
            "role": "system",
            "content": instrucoes
        }
    ]

    mensagens_completas.extend(
        mensagens
    )

    texto = consultar_modelo(
        mensagens_completas
    )

    texto = limpar_json_modelo(
        texto
    )

    try:

        resultado = json.loads(
            texto
        )

        if not isinstance(
            resultado,
            dict
        ):
            raise ValueError(
                "JSON não é objeto."
            )

        if "acao" not in resultado:
            raise ValueError(
                "JSON não contém o campo 'acao'."
            )

        return resultado

    except Exception as erro:

        print()
        print(
            "[ERRO] Modelo retornou uma decisão inválida:"
        )
        print(
            str(erro)
        )
        print()
        print(
            "Resposta recebida do modelo:"
        )
        print(
            truncar_texto(
                texto,
                4000
            )
        )

               # JSON inválido: solicitar nova decisão ao modelo.
        mensagens_completas.append(
            {
                "role": "user",
                "content": (
                    "A resposta anterior não foi um JSON válido.\n\n"
                    "Erro encontrado: "
                    + str(erro)
                    + "\n\n"
                    "Escolha novamente uma ação válida. "
                    "Responda SOMENTE com JSON válido, "
                    "sem explicações ou texto fora do JSON."
                )
            }
        )

        print()
        print(
            "[Recuperação] Solicitando nova decisão ao modelo..."
        )

        nova_resposta = consultar_modelo(
            mensagens_completas
        )

        nova_resposta = limpar_json_modelo(
            nova_resposta
        )

        try:

            nova_acao = json.loads(
                nova_resposta
            )

            if not isinstance(
                nova_acao,
                dict
            ):
                raise ValueError(
                    "JSON não é objeto."
                )

            if "acao" not in nova_acao:
                raise ValueError(
                    "JSON não contém o campo 'acao'."
                )

            return nova_acao

        except Exception as novo_erro:

            print()
            print(
                "[ERRO] Nova decisão também é inválida:"
            )
            print(
                str(novo_erro)
            )

            return {
                "acao": "finalizar",
                "mensagem": (
                    "Não foi possível obter uma "
                    "decisão válida do modelo."
                ),
                "erro": str(novo_erro)
            }
# =========================================================
# EXECUTAR AÇÃO
# =========================================================

def executar_acao(
    acao,
    somente_analise=False
):

    tipo = acao.get(
        "acao"
    )

    if tipo == "listar_arquivos":

        return (
            True,
            listar_arquivos()
        )

    if tipo == "mapear_projeto":

        return (
            True,
            mapear_projeto()
        )

    if tipo == "ler_arquivo":

        caminho = acao.get(
            "caminho"
        )

        if not caminho:

            return (
                False,
                "ERRO: caminho não informado."
            )

        resultado = ler_arquivo(
            caminho
        )

        return (
            not resultado.startswith("ERRO"),
            (
                "RESULTADO DA LEITURA DE "
                f"{caminho}:\n"
                + resultado
            )
        )

    if tipo == "verificar_dependencia":

        pacote = acao.get(
            "pacote"
        )

        resultado = (
            verificar_dependencia(
                pacote
            )
        )

        return (
            not resultado.startswith("ERRO"),
            resultado
        )

    if somente_analise:

        if tipo in {
            "criar_arquivo",
            "instalar_dependencia",
            "executar",
            "executar_interativo"
        }:

            return (
                False,
                (
                    "AÇÃO BLOQUEADA: o agente "
                    "está em modo somente análise."
                )
            )

    if tipo == "alterar_arquivo":

        caminho = acao.get("caminho")

        conteudo = acao.get(
            "conteudo",
            ""
        )

        return alterar_arquivo(
            caminho,
            conteudo
        )


    if tipo == "excluir_arquivo":

        caminho = acao.get("caminho")

        return excluir_arquivo(
            caminho
        )


    if tipo == "localizar_arquivos":

        termo = acao.get(
            "termo",
            ""
        )

        return localizar_arquivos(
            termo
        )


    if tipo == "verificar_arquivo":

        caminho = acao.get("caminho")

        return verificar_arquivo(
            caminho
        )

    if tipo == "criar_arquivo":

        caminho = acao.get(
            "caminho"
        )

        conteudo = acao.get(
            "conteudo"
        )

        if not caminho:

            return (
                False,
                "ERRO: caminho não informado."
            )

        if conteudo is None:

            return (
                False,
                "ERRO: conteúdo não informado."
            )

        resultado = escrever_arquivo(
            caminho,
            conteudo
        )

        return (
            not resultado.startswith("ERRO"),
            resultado
        )

    if tipo == "instalar_dependencia":

        pacote = acao.get(
            "pacote"
        )

        resultado = instalar_dependencia(
            pacote
        )

        return (
            not resultado.startswith("ERRO"),
            resultado
        )

    if tipo == "executar":

        comando = acao.get(
            "comando"
        )

        if not comando:

            return (
                False,
                "ERRO: comando não informado."
            )

        resultado = executar_comando(
            comando
        )

        return (
            not resultado.startswith("ERRO"),
            resultado
        )

    if tipo == "executar_python":

        arquivo = acao.get(
            "arquivo"
        )

        if not arquivo:
            return (
                False,
                "ERRO: arquivo Python não informado."
            )

        caminho = obter_caminho_seguro(
            arquivo
        )

        if caminho is None:
            return (
                False,
                "ERRO: caminho do arquivo Python não autorizado."
            )

        if not caminho.exists():
            return (
                False,
                f"ERRO: arquivo Python não encontrado: {arquivo}"
            )

        comando = f'python "{caminho}"'

        resultado = executar_comando(
            comando
        )

        return (
            not resultado.startswith("ERRO"),
            resultado
        )
    if tipo == "executar_interativo":

        comando = acao.get(
            "comando"
        )

        if not comando:

            return (
                False,
                "ERRO: comando não informado."
            )

        resultado = (
            executar_comando_interativo(
                comando
            )
        )

        return (
            not resultado.startswith("ERRO"),
            resultado
        )

    if tipo == "salvar_memoria":

        conteudo = acao.get(
            "conteudo"
        )

        if not conteudo:

            return (
                False,
                "ERRO: memória vazia."
            )

        resultado = adicionar_memoria(
            conteudo
        )

        return (
            not resultado.startswith("ERRO"),
            resultado
        )

    if tipo == "responder":

        return (
            True,
            acao.get(
                "mensagem",
                "Sem resposta."
            )
        )

    if tipo == "finalizar":

        return (
            True,
            acao.get(
                "mensagem",
                "Tarefa concluída."
            )
        )

    return (
        False,
        f"ERRO: ação desconhecida: {tipo}"
    )


# =========================================================
# IDENTIFICAR PEDIDO DE ANÁLISE
# =========================================================

def pedido_somente_analise(prompt):

    texto = prompt.lower()

    termos = [

        "analisar o projeto",
        "analise o projeto",
        "analisar projeto",
        "analise projeto",
        "mapear o projeto",
        "mapear projeto",
        "mapeamento",
        "mapa do projeto",
        "conhecer o projeto",
        "entender o projeto",
        "auditoria",
        "auditar o projeto",
        "diagnóstico",
        "diagnostico",
        "investigar o projeto",
        "verificar o projeto",
        "examinar o projeto",
        "fazer um resumo do projeto",
        "resumo do projeto",

    ]

    return any(
        termo in texto
        for termo in termos
    )


# =========================================================
# ANÁLISE CONTROLADA
# =========================================================

def executar_analise_controlada(prompt):

    """
    Para pedidos de análise não deixamos o modelo
    ficar escolhendo ações indefinidamente.

    O fluxo é controlado pelo próprio agente.
    """

    print()
    print(
        "[Análise] Mapeando projeto..."
    )

    mapa = mapear_projeto()

    print()
    print("--- MAPA ---")
    print(
        truncar_texto(
            mapa,
            40_000
        )
    )
    print("--- FIM DO MAPA ---")

    arquivos = encontrar_arquivos_fundamentais()

    descobertas = []

    # Prioriza README, requirements e configurações
    prioridade = []

    for caminho in arquivos:

        nome = str(caminho).lower()

        peso = 10

        if "readme" in nome:
            peso = 100
        elif "requirements" in nome:
            peso = 90
        elif "settings" in nome:
            peso = 85
        elif "urls" in nome:
            peso = 80
        elif "middleware" in nome:
            peso = 75
        elif "models" in nome:
            peso = 70
        elif "views" in nome:
            peso = 65

        prioridade.append(
            (peso, caminho)
        )

    prioridade.sort(
        reverse=True
    )

    # Não carrega centenas de arquivos de uma vez.
    max_arquivos = 15

    for _, caminho in prioridade[:max_arquivos]:

        print()
        print(
            "[Análise] Lendo:",
            caminho
        )

        conteudo = ler_arquivo(
            caminho
        )

        if conteudo.startswith("ERRO"):
            continue

        descobertas.append(
            f"\n### {caminho}\n\n"
            f"{truncar_texto(conteudo, 30_000)}"
        )

    contexto = (
        "PEDIDO ORIGINAL:\n"
        + prompt
        + "\n\nMAPA:\n"
        + truncar_texto(mapa, 60_000)
        + "\n\nARQUIVOS RELEVANTES:\n"
        + "\n".join(descobertas)
    )

    mensagens = [
        {
            "role": "system",
            "content": f"""
Você é um auditor de software.

Analise SOMENTE as evidências fornecidas.

Não invente fatos.

Produza um diagnóstico objetivo contendo:

1. Arquitetura identificada
2. Tecnologias identificadas
3. Organização do projeto
4. Dependências
5. Segurança
6. Multi-tenancy, se existir
7. Auditoria
8. Pontos fortes
9. Problemas encontrados
10. Riscos
11. Recomendações

Não faça alterações.
Não sugira que uma alteração já foi realizada.
""",
        },
        {
            "role": "user",
            "content": contexto
        }
    ]

    print()
    print(
        "[Análise] Gerando diagnóstico..."
    )

    diagnostico = consultar_auditor(
        mensagens
    )

    diagnostico = truncar_texto(
        diagnostico,
        80_000
    )

    salvar_resultado = adicionar_memoria(
        "DIAGNÓSTICO DA ANÁLISE\n\n"
        + diagnostico
    )

    print()
    print(
        "[Análise] Memória:",
        salvar_resultado
    )

    return diagnostico


# =========================================================
# CICLO AUTOMÁTICO
# =========================================================

def executar_pedido_automatico(prompt):

    somente_analise = (
        pedido_somente_analise(
            prompt
        )
    )

    # IMPORTANTE:
    # Análise possui fluxo próprio.
    if somente_analise:

        return executar_analise_controlada(
            prompt
        )

    mensagens = [

        {
            "role": "user",
            "content": (
                "PEDIDO ORIGINAL:\n"
                + prompt
            )
        }

    ]

    historico_acoes = []

    for etapa in range(
        1,
        MAX_ETAPAS + 1
    ):

        print()
        print(
            f"[Etapa {etapa}/"
            f"{MAX_ETAPAS}] Analisando..."
        )

        acao = decidir_acao(
            mensagens,
            somente_analise
        )

        tipo = acao.get(
            "acao"
        )

        # -----------------------------------------
        # DETECTAR REPETIÇÃO
        # -----------------------------------------

        historico_acoes.append(
            json.dumps(
                acao,
                sort_keys=True,
                ensure_ascii=False
            )
        )

        ultimas = historico_acoes[-3:]

        repetidas = (
            len(ultimas) == 3
            and len(set(ultimas)) == 1
        )

        if repetidas:

            print(
                "Atenção: ação repetida "
                "detectada."
            )

            mensagens.append(
                {
                    "role": "user",
                    "content": (
                        "Você repetiu exatamente "
                        "a mesma ação três vezes. "
                        "NÃO repita. "
                        "Escolha outra ação ou "
                        "finalize a tarefa com base "
                        "nas evidências já obtidas."
                    )
                }
            )

            acao = decidir_acao(
                mensagens,
                somente_analise
            )

            tipo = acao.get(
                "acao"
            )

        print(
            f"Ação escolhida: {tipo}"
        )

        # -----------------------------------------
        # FINALIZAR
        # -----------------------------------------

        if tipo == "finalizar":

            return acao.get(
                "mensagem",
                "Tarefa concluída."
            )

        # -----------------------------------------
        # RESPONDER
        # -----------------------------------------

        if tipo == "responder":

            # Nunca permitir resposta prematura.
            # Só pode responder depois de uma ferramenta real.
            ferramentas_usadas = [
                x
                for x in historico_acoes
                if '"acao": "responder"' not in x
                and '"acao": "finalizar"' not in x
            ]

            if not ferramentas_usadas:

                print(
                    "Resposta prematura bloqueada."
                )

                mensagens.append(
                    {
                        "role": "user",
                        "content": (
                            "RESPOSTA PREMATURA BLOQUEADA.\n\n"
                            "Você ainda não utilizou nenhuma ferramenta. "
                            "Não responda ao usuário agora. "
                            "Escolha uma ferramenta apropriada para "
                            "obter evidências reais antes de responder."
                        )
                    }
                )

                continue

            return acao.get(
                "mensagem",
                "Não foi possível concluir."
            )
        # -----------------------------------------
        # EXECUTAR
        # -----------------------------------------

        sucesso, resultado = executar_acao(
            acao,
            somente_analise
        )

        resultado_contexto = truncar_texto(
            resultado,
            MAX_RESULTADO_FERRAMENTA
        )

        print()
        print(
            "--- RESULTADO DA AÇÃO ---"
        )
        print(
            resultado_contexto
        )
        print(
            "--- FIM DO RESULTADO ---"
        )

        # -----------------------------------------
        # CONTEXTO DO MODELO
        # -----------------------------------------

        mensagens.append(
            {
                "role": "assistant",
                "content": json.dumps(
                    acao,
                    ensure_ascii=False
                )
            }
        )

        mensagens.append(
            {
                "role": "user",
                "content": (
                    "A ferramenta executou "
                    "a ação.\n\n"
                    f"SUCESSO: {sucesso}\n\n"
                    "RESULTADO REAL:\n"
                    + resultado_contexto
                    + "\n\n"
                    "Continue a tarefa original.\n"
                    "Não invente informações."
                )
            }
        )

        if not sucesso:

            mensagens.append(
                {
                    "role": "user",
                    "content": (
                        "A ação apresentou um "
                        "erro real.\n\n"
                        "Não finja que funcionou.\n"
                        "Analise o erro e escolha "
                        "uma ação apropriada."
                    )
                }
            )

    return (
        "O agente atingiu o limite de "
        f"{MAX_ETAPAS} etapas sem concluir "
        "a tarefa."
    )


# =========================================================
# COMANDOS MANUAIS
# =========================================================

def processar_comando_manual(prompt):

    if prompt.lower() == "/projeto":

        print()
        print(
            f"Projeto atual: "
            f"{PASTA_PROJETO}"
        )
        print()

        return True

    if prompt.lower() == "/memoria":

        print()
        print("--- MEMÓRIA ---")
        print(
            ler_memoria()
        )
        print("--- FIM ---")
        print()

        return True

    if prompt.lower() == "/mapear":

        print()
        print(
            "==================================="
        )
        print(
            "       MAPEAMENTO DO PROJETO"
        )
        print(
            "==================================="
        )

        resultado = mapear_projeto()

        print(resultado)
        print()

        return True

    if prompt.startswith("/ler "):

        caminho = prompt[
            5:
        ].strip()

        print()
        print("--- CONTEÚDO ---")
        print(
            ler_arquivo(
                caminho
            )
        )
        print("--- FIM ---")
        print()

        return True

    if prompt.startswith("/criar "):

        caminho = prompt[
            7:
        ].strip()

        if not MODO_EXECUCAO:

            print(
                "ERRO: agente em modo "
                "somente análise."
            )

            return True

        print()
        print(
            f"Digite o conteúdo de {caminho}."
        )
        print(
            "Quando terminar, digite /fim."
        )
        print()

        linhas = []

        while True:

            linha = input()

            if linha == "/fim":
                break

            linhas.append(
                linha
            )

        resultado = escrever_arquivo(
            caminho,
            "\n".join(linhas)
        )

        print()
        print(resultado)
        print()

        return True

    if prompt.startswith("/executar "):

        comando = prompt[
            10:
        ].strip()

        if (
            comando.lower().startswith("python ")
            or
            comando.lower().startswith(
                "python.exe "
            )
        ):

            resultado = (
                executar_comando_interativo(
                    comando
                )
            )

        else:

            resultado = (
                executar_comando(
                    comando
                )
            )

        print()
        print("--- RESULTADO ---")
        print(resultado)
        print("--- FIM ---")
        print()

        return True

    return False


# =========================================================
# MAIN
# =========================================================

def main():

    escolher_projeto()

    garantir_pasta_agente()

    print(
        "==================================="
    )
    print(
        "       MEU AGENTE PROGRAMADOR"
    )
    print(
        "==================================="
    )
    print()

    print(
        "Modelo Ollama:"
    )
    print(
        MODEL
    )
    print()

    print(
        "Projeto autorizado:"
    )
    print(
        PASTA_PROJETO
    )
    print()

    print(
        "Modo de execução:"
    )

    if MODO_EXECUCAO:

        print(
            "ALTERAÇÕES AUTORIZADAS "
            "QUANDO SOLICITADAS"
        )

    else:

        print(
            "SOMENTE ANÁLISE"
        )

    print()

    print(
        "Comandos disponíveis:"
    )
    print(
        "  /sair"
    )
    print(
        "  /projeto"
    )
    print(
        "  /mapear"
    )
    print(
        "  /memoria"
    )
    print(
        "  /ler arquivo.py"
    )
    print(
        "  /criar arquivo.txt"
    )
    print(
        "  /executar python arquivo.py"
    )
    print()

    while True:

        try:

            prompt = input(
                "Você > "
            ).strip()

        except KeyboardInterrupt:

            print(
                "\nEncerrando..."
            )
            break

        except EOFError:

            print(
                "\nEncerrando..."
            )
            break

        if not prompt:
            continue

        if prompt.lower() == "/sair":

            print(
                "Encerrando..."
            )
            break

        if processar_comando_manual(
            prompt
        ):
            continue

        try:

            print()
            print(
                "==================================="
            )
            print(
                "      EXECUÇÃO AUTOMÁTICA"
            )
            print(
                "==================================="
            )

            resultado = (
                executar_pedido_automatico(
                    prompt
                )
            )

            print()
            print(
                "==================================="
            )
            print(
                "             FINAL"
            )
            print(
                "==================================="
            )
            print(
                resultado
            )
            print()

        except KeyboardInterrupt:

            print(
                "\nExecução interrompida."
            )

        except Exception as erro:

            print()
            print(
                "Erro inesperado:"
            )
            print(
                erro
            )
            print()


# =========================================================
# INICIAR
# =========================================================

if __name__ == "__main__":
    main()








