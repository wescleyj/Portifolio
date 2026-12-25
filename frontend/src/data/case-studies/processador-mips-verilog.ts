import type { CaseStudy } from '../caseStudies';

const study: CaseStudy = {
  slug: 'processador-mips-verilog',
  languages: ['Verilog'],
  coauthors: ['Rafael Eustáquio Pinto'],
  pt: {
    seoTitle: 'Processador MIPS monociclo em Verilog: estudo de caso',
    seoDescription: 'Processador MIPS de 32 bits e ciclo único em Verilog: datapath, unidade de controle, simulação no ModelSim e placa Altera DE2.',
    sections: [
      {
        heading: 'O problema',
        paragraphs: [
          'Montar um processador que execute cada instrução MIPS em um único ciclo, juntando as práticas de Laboratório de Arquitetura e Organização de Computadores I no CEFET-MG.',
        ],
      },
      {
        heading: 'Instruções',
        items: [
          'Tipo R: add, sub, and, or e slt.',
          'Tipo I: lw, sw, beq e addi.',
          'Tipo J: j.',
        ],
      },
      {
        heading: 'Datapath e controle',
        paragraphs: [
          'Cada bloco é um módulo: contador de programa, memórias de instrução e de dados separadas (arquitetura Harvard), 32 registradores, ULA e extensor de sinal. A unidade de controle decodifica o opcode e um segundo controle define a operação da ULA a partir do campo funct.',
        ],
      },
      {
        heading: 'Teste e placa',
        paragraphs: [
          'Um testbench valida o comportamento no ModelSim com um programa que passa por desvio, escrita e leitura de memória. Na placa Altera DE2, os displays de sete segmentos mostram o contador de programa, a operação e os valores em uso.',
        ],
      },
    ],
  },
  en: {
    seoTitle: 'Single-cycle MIPS processor in Verilog: case study',
    seoDescription: '32-bit single-cycle MIPS processor in Verilog: datapath, control unit, ModelSim simulation and an Altera DE2 board.',
    sections: [
      {
        heading: 'The problem',
        paragraphs: [
          'Building a processor that executes each MIPS instruction in a single cycle, bringing together the Computer Architecture and Organization Lab I assignments at CEFET-MG.',
        ],
      },
      {
        heading: 'Instructions',
        items: [
          'R-type: add, sub, and, or and slt.',
          'I-type: lw, sw, beq and addi.',
          'J-type: j.',
        ],
      },
      {
        heading: 'Datapath and control',
        paragraphs: [
          'Each block is a module: program counter, separate instruction and data memories (Harvard architecture), 32 registers, ALU and sign extender. The control unit decodes the opcode and a second control picks the ALU operation from the funct field.',
        ],
      },
      {
        heading: 'Testing and board',
        paragraphs: [
          'A testbench validates behavior in ModelSim with a program that exercises a branch and a memory write and read. On the Altera DE2 board, seven-segment displays show the program counter, the operation and the values in use.',
        ],
      },
    ],
  },
};

export default study;
