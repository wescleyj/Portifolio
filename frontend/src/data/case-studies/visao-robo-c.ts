import type { CaseStudy } from '../caseStudies';

const study: CaseStudy = {
  slug: 'visao-robo-c',
  languages: ['C'],
  coauthors: ['Giovanni Estevam dos Santos'],
  pt: {
    seoTitle: 'Visão de robô em C com autômatos (DFA): estudo de caso',
    seoDescription: 'Programas em C que reconhecem a pista, estimam curvas e detectam obstáculos a partir de linhas de pixels, usando autômatos finitos.',
    sections: [
      {
        heading: 'O problema',
        paragraphs: [
          'Um robô percorre uma pista preta com bordas brancas e centro vermelho. Cada linha da imagem chega como um vetor de inteiros, e o programa precisa dizer se a pista está ali, para onde ela vai e se há algo no caminho. É o projeto de Laboratório de Algoritmos e Estruturas de Dados I no CEFET-MG.',
        ],
      },
      {
        heading: 'Ideia central',
        paragraphs: [
          'Os pixels viram tipos (preto, vermelho, branco) e pixels iguais em sequência viram um segmento, guardado em uma lista encadeada. A pista completa é o padrão 1 3 2 3 1, reconhecido por um autômato finito determinístico montado à mão em uma tabela.',
        ],
      },
      {
        heading: 'As três partes',
        items: [
          'Parte 1: encontrar o padrão da pista em uma linha.',
          'Parte 2: calcular o ponto médio da faixa vermelha em várias linhas e, se ao menos 70% delas forem válidas, classificar em reta, curva à esquerda ou à direita pelo deslocamento médio.',
          'Parte 3: detectar um obstáculo que divide a faixa vermelha, com um autômato ampliado para nove estados.',
        ],
      },
      {
        heading: 'Limites',
        paragraphs: [
          'A entrada é um vetor de valores, não uma câmera: o projeto trata da lógica de reconhecimento, com apenas três cores exatas.',
        ],
      },
    ],
  },
  en: {
    seoTitle: 'Robot vision in C with automata (DFA): case study',
    seoDescription: 'C programs that recognize a track, estimate curves and detect obstacles from rows of pixels using deterministic finite automata.',
    sections: [
      {
        heading: 'The problem',
        paragraphs: [
          'A robot follows a black track with white edges and a red center. Each image row arrives as an array of integers, and the program must say whether the track is there, where it goes and whether something is in the way. It was the Algorithms and Data Structures Lab I project at CEFET-MG.',
        ],
      },
      {
        heading: 'Core idea',
        paragraphs: [
          'Pixels become types (black, red, white) and runs of equal pixels become segments stored in a linked list. A complete track is the pattern 1 3 2 3 1, matched by a deterministic finite automaton written by hand as a table.',
        ],
      },
      {
        heading: 'The three parts',
        items: [
          'Part 1: find the track pattern in one row.',
          'Part 2: compute the midpoint of the red band across rows and, if at least 70% are valid, classify it as straight, left or right curve from the average shift.',
          'Part 3: detect an obstacle splitting the red band, with the automaton extended to nine states.',
        ],
      },
      {
        heading: 'Limits',
        paragraphs: [
          'The input is an array of values, not a camera: the project is about the recognition logic, with only three exact colors.',
        ],
      },
    ],
  },
};

export default study;
