import tkinter as tk

# Configuração da janela principal
janela = tk.Tk()
janela.title('Tela Ola Mundo')
janela.geometry('300x200')
janela.configure(bg='lightblue')

# Criação do label com o texto 'Olá, Mundo!'
label = tk.Label(janela, text='Olá, Mundo!', font=('Arial', 16), bg='lightblue', fg='black')
label.pack(pady=20)

# Execução da janela principal
janela.mainloop()