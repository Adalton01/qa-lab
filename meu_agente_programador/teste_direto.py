#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Teste direto do agente sem interface interativa
"""

import sys
sys.path.insert(0, r"C:\Users\Dalton\Desktop\meu_agente_programador")

from agente import (
    executar_pedido_automatico,
    PASTA_AGENTE,
    PASTA_PROJETO,
    inicializar_memoria,
    pasta_memoria,
    novo_estado_tarefa,
    ESTADO_TAREFA,
    MODEL
)

# Configurar ambiente
inicializar_memoria()
pasta_memoria()

# Usar pasta do agente como projeto
PASTA_PROJETO = PASTA_AGENTE

print("=" * 60)
print("TESTE DIRETO DO AGENTE")
print("=" * 60)
print(f"Modelo: {MODEL}")
print(f"Projeto: {PASTA_PROJETO}")
print("=" * 60)

# Teste com um prompt conversacional
prompt_teste = "explique o que é Python"

print(f"\nPrompt: {prompt_teste}")
print("-" * 60)

resultado = executar_pedido_automatico(prompt_teste)

print("-" * 60)
print(f"Resultado: {resultado}")
print("=" * 60)
