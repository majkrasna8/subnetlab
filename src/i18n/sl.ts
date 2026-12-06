// sl.ts: vsa slovenska besedila aplikacije.
//
// The type Record<MessageKey, string> makes TypeScript check that this file
// has EXACTLY the same keys as en.ts: a missing or misspelled key is a
// compile error, so no text can be left untranslated by accident.
//
// Slovenian has four plural forms, chosen by Intl.PluralRules:
//   one (1, 101 ...)   two (2, 102 ...)   few (3, 4, 103 ...)   other (0, 5-100 ...)
// Adjectives and verbs agree with the number too, so whole phrases go into
// the plural forms: {n|one:# omrežni bit|two:# omrežna bita|few:# omrežni biti|other:# omrežnih bitov}
//
// Terms: network = omrežje, subnet = podomrežje, mask = maska, prefix = predpona,
// broadcast address = naslov za razpršeno oddajanje, host = gostitelj.

import type { MessageKey } from './en'

export const sl: Record<MessageKey, string> = {
  // App shell
  'app.title': 'SubnetLab',
  'nav.practice': 'Vaje',
  'nav.calculator': 'Kalkulator',
  'lang.label': 'Jezik',
  'app.pageTitle': '{page} · SubnetLab',

  // Page for an unknown address
  'notFound.title': 'Strani ni mogoče najti',
  'notFound.text': 'Na tem naslovu ni ničesar. Morda je napačno vpisan ali pa je bila stran premaknjena.',
  'notFound.back': 'Na vaje',

  // Calculator page
  'calc.inputLabel': 'Naslov IPv4 ali IPv6 s predpono',
  'calc.inputHint': 'Primeri: 192.168.10.77/26 · 10.0.0.1 255.255.0.0 · 2001:db8::1/64',
  'calc.results': 'Rezultati',
  'calc.binary': 'Izračun v dvojiškem zapisu',
  'calc.address': 'Naslov',
  'calc.prefix': 'Predpona',
  'calc.bits':
    '{network|one:# omrežni bit|two:# omrežna bita|few:# omrežni biti|other:# omrežnih bitov} + {host|one:# gostiteljski bit|two:# gostiteljska bita|few:# gostiteljski biti|other:# gostiteljskih bitov}',
  'calc.mask': 'Maska podomrežja',
  'calc.wildcard': 'Obratna maska (wildcard)',
  'calc.network': 'Naslov omrežja',
  'calc.broadcast': 'Naslov za razpršeno oddajanje',
  'calc.firstHost': 'Prvi uporabni naslov',
  'calc.lastHost': 'Zadnji uporabni naslov',
  'calc.totalAddresses': 'Vseh naslovov',
  'calc.usableHosts': 'Uporabnih naslovov',
  'calc.power': '2^{exp} = {value}',
  'calc.note31':
    '/31 je povezava točka–točka (RFC 3021): uporabna sta oba naslova, naslova omrežja in naslova za razpršeno oddajanje ni.',
  'calc.note32': '/32 je en sam gostitelj: naslov omrežja, naslov za razpršeno oddajanje in naslov gostitelja so isti.',
  'calc.binaryNetwork': 'Naslov omrežja = naslov AND maska',
  'calc.binaryBroadcast': 'Naslov za razpršeno oddajanje = naslov omrežja OR obratna maska',
  'calc.binaryHosts': 'Uporabni naslovi ležijo med naslovom omrežja in naslovom za razpršeno oddajanje',
  'calc.compressed': 'Skrajšan zapis',
  'calc.expanded': 'Polni zapis',
  'calc.firstAddress': 'Prvi naslov',
  'calc.lastAddress': 'Zadnji naslov',
  'calc.subnets64': 'Podomrežij /64',
  'calc.first64': 'Prva podomrežja /64',
  'calc.v6BinaryHint': 'Modri biti pripadajo predponi in ostanejo v naslovu omrežja; oranžni biti postanejo 0.',

  // Calculator: splitting
  'calc.split': 'Razdeli to omrežje',
  'calc.mode.equal': 'Enaka podomrežja',
  'calc.mode.vlsm': 'VLSM',
  'calc.count': 'Število podomrežij',
  'calc.splitSummary':
    'Izposodimo si {bits|one:# bit|two:# bita|few:# bite|other:# bitov}: {count|one:# podomrežje|two:# podomrežji|few:# podomrežja|other:# podomrežij} /{prefix}, vsako ima {size|one:# naslov|two:# naslova|few:# naslove|other:# naslovov} (uporabnih: {usable}).',
  'calc.tableLimited': 'Prikazanih je prvih {shown} od {total}.',
  'calc.vlsmInput': 'Potrebno število gostiteljev, ločeno z vejicami. Imena niso obvezna: Prodaja=50, IT=20',
  'calc.vlsmFree': 'Prostih naslovov v omrežju: {free}.',
  'calc.col.n': '#',
  'calc.col.name': 'Ime',
  'calc.col.hostsNeeded': 'Potrebnih gostiteljev',
  'calc.col.subnet': 'Podomrežje',
  'calc.col.range': 'Uporabni naslovi',
  'calc.col.broadcast': 'Broadcast',
  'calc.col.usable': 'Uporabnih',
  'calc.col.unused': 'Neporabljenih',

  // Errors from the library (SubnetError codes)
  'error.invalidAddress': 'To ni veljaven naslov IPv4 ali IPv6.',
  'error.invalidPrefix': 'Predpona manjka ali ni veljavna. Dodaj jo, npr. /24 za IPv4 ali /64 za IPv6.',
  'error.invalidMask': 'Ta maska podomrežja ni veljavna: enice morajo biti strnjene, npr. 255.255.255.0.',
  'error.invalidCount': 'Vnesi celo število podomrežij od 1 do {max}.',
  'error.tooManySubnets': 'To omrežje nima dovolj gostiteljskih bitov za toliko podomrežij.',
  'error.invalidHosts': 'Vsako število gostiteljev mora biti celo število, vsaj 1.',
  'error.notEnoughSpace': 'Zahtevana podomrežja ne gredo v to omrežje.',

  // Practice page
  'practice.level': 'Težavnost',
  'level.easy': 'Lahko',
  'level.medium': 'Srednje',
  'level.hard': 'Težko',
  'practice.answerLabel': 'Tvoj odgovor',
  'practice.check': 'Preveri',
  'practice.next': 'Naslednja naloga',
  'practice.correct': 'Pravilno!',
  'practice.wrong': 'Ni čisto prav.',
  'practice.correctAnswerIs': 'Pravilen odgovor je {answer}.',
  'practice.unreadable': 'Tega odgovora ne razumem. Vnesi {format}.',
  'practice.hint.notShortest': 'Naslov je pravi, vendar ni zapisan v najkrajši obliki.',
  'practice.hint.notFull': 'Naslov je pravi, vendar ni zapisan v polni obliki.',
  'practice.showExplanation': 'Pokaži rešitev',
  'practice.hideExplanation': 'Skrij rešitev',
  'practice.explanation': 'Po korakih',
  'practice.points': '+{points}',
  'practice.streakLost': 'Tvoj niz se je končal pri {streak}.',

  // Score and streak
  'progress.title': 'Tvoj napredek',
  'progress.score': 'Točke',
  'progress.streak': 'Niz',
  'progress.best': 'Najdaljši niz',
  'progress.accuracy': 'Uspešnost',
  'progress.percent': '{value} %',
  'progress.accuracyDetail': 'pravilnih: {correct} od {attempts}',
  'progress.reset': 'Ponastavi napredek',
  'progress.resetConfirm': 'Želiš ponastaviti točke, nize in uspešnost? Tega ni mogoče razveljaviti.',

  // Expected answer formats
  'format.ipv4': 'naslov IPv4, npr. 192.168.1.0',
  'format.number': 'celo število, npr. 62',
  'format.ipv4Cidr': 'naslov s predpono, npr. 10.0.0.0/24',
  'format.ipv6Network': 'naslov IPv6, npr. 2001:db8:abcd::/48',
  'format.ipv6Compressed': 'skrajšan naslov IPv6, npr. 2001:db8::1',
  'format.ipv6Full': 'poln naslov IPv6, npr. 2001:0db8:0000:0000:0000:0000:0000:0001',

  // Questions
  'q.network': 'Kateri je naslov omrežja za {address}/{prefix}?',
  'q.broadcast': 'Kateri je naslov za razpršeno oddajanje (broadcast) za {address}/{prefix}?',
  'q.firstHost': 'Kateri je prvi uporabni naslov gostitelja v {address}/{prefix}?',
  'q.lastHost': 'Kateri je zadnji uporabni naslov gostitelja v {address}/{prefix}?',
  'q.usableHosts': 'Koliko uporabnih naslovov gostiteljev ima podomrežje naslova {address}/{prefix}?',
  'q.mask': 'Katera je maska podomrežja za {address}/{prefix}?',
  'q.wildcard': 'Katera je obratna maska (wildcard) za {address}/{prefix}?',
  'q.split':
    'Omrežje {network}/{prefix} razdelimo na {count|one:# podomrežje|two:# enako veliki podomrežji|few:# enako velika podomrežja|other:# enako velikih podomrežij} in si pri tem izposodimo čim manj bitov. Katero je podomrežje št. {n}? Odgovori s predpono, npr. 10.0.0.0/24.',
  'q.vlsm':
    'Razdeli {network}/{prefix} z metodo VLSM, od največjega omrežja naprej in od začetka obsega. Potrebni gostitelji: {list}. Katero podomrežje dobi {target}? Odgovori s predpono, npr. 10.0.0.0/24.',
  'q.v6Network': 'Katera je omrežna predpona za {address}/{prefix}?',
  'q.v6Compress': 'Zapiši {address} v najkrajši obliki.',
  'q.v6Expand': 'Zapiši {address} v polni obliki: vseh 8 skupin s po 4 števkami.',

  // Labels for binary lines
  'bin.address': 'naslov',
  'bin.mask': 'maska',
  'bin.wildcard': 'obratna m.',
  'bin.network': 'omrežje',
  'bin.broadcast': 'broadcast',
  'bin.subnet': 'podomrežje',
  'bin.firstHost': 'prvi naslov',
  'bin.lastHost': 'zadnji naslov',
  'bin.group': 'skupina {n}',
  'bin.groupBefore': 'skupina',
  'bin.groupAfter': 'rezultat',
  'bin.legendNetwork': 'omrežni biti',
  'bin.legendHost': 'gostiteljski biti',

  // Explanation steps
  'step.prefixSplit':
    '/{prefix} pomeni, da je prvih {prefix} bitov omrežni del, {hostBits|one:zadnji bit pa je|two:zadnja # bita pa sta|few:zadnji # biti pa so|other:zadnjih # bitov pa je} gostiteljski del.',
  'step.andMask':
    'Zapiši naslov in masko v dvojiškem zapisu ter ju bit za bitom združi z operacijo AND (1 AND 1 = 1, vse drugo = 0). Omrežni biti ostanejo, vsi gostiteljski biti postanejo 0. Tako dobiš naslov omrežja.',
  'step.orWildcard':
    'Obratna maska {wildcard} je maska z obrnjenimi biti. Naslov omrežja z njo združi z operacijo OR (0 OR 0 = 0, vse drugo = 1): vsi gostiteljski biti postanejo 1. Tako dobiš naslov za razpršeno oddajanje.',
  'step.octetBoundary':
    'Bližnjica: /{prefix} je večkratnik števila 8, zato {keep|one:prvi oktet ostane nespremenjen|two:prva # okteta ostaneta nespremenjena|few:prvi # okteti ostanejo nespremenjeni|other:prvih # oktetov ostane nespremenjenih}. Preostali okteti so v naslovu omrežja 0, v naslovu za razpršeno oddajanje pa 255.',
  'step.blockShortcut':
    'Bližnjica brez dvojiškega zapisa: predpona se konča v {octet}. oktetu, kjer ima maska vrednost {maskOctet}. Velikost bloka = 256 − {maskOctet} = {block}, zato se podomrežja začnejo pri večkratnikih števila {block}. Vrednost {value} leži v bloku {start}–{end}: naslov omrežja ima v tem oktetu {start}, naslov za razpršeno oddajanje pa {end}. Okteti za njim so 0 (omrežje) oziroma 255 (broadcast).',
  'step.plusOne': 'Prvi uporabni naslov je naslov omrežja + 1: {network} + 1 = {result}.',
  'step.minusOne': 'Zadnji uporabni naslov je naslov za razpršeno oddajanje − 1: {broadcast} − 1 = {result}.',
  'step.hostCount':
    'Število gostiteljskih bitov je {hostBits}, zato je vseh naslovov 2^{hostBits} = {total}. Odštej 2 (naslov omrežja in naslov za razpršeno oddajanje): {total} − 2 = {usable|one:# uporaben naslov|two:# uporabna naslova|few:# uporabni naslovi|other:# uporabnih naslovov}.',
  'step.maskFromPrefix':
    'Maska ima najprej {prefix|one:# enico|two:# enici|few:# enice|other:# enic}, nato {hostBits|one:# ničlo|two:# ničli|few:# ničle|other:# ničel}. Vsako skupino 8 bitov pretvori v desetiško število.',
  'step.invertMask':
    'Obratna maska je maska z obrnjenimi biti (1 → 0, 0 → 1). Hitra kontrola: vsak oktet je 255 minus oktet maske.',
  'step.borrowBits':
    'Za {count|one:# podomrežje|two:# podomrežji|few:# podomrežja|other:# podomrežij} si moramo izposoditi {bits|one:# bit|two:# bita|few:# bite|other:# bitov}, ker je 2^{bits} = {power} prva potenca števila 2, ki je ≥ {count}.',
  'step.newPrefix': 'Nova predpona je /{old} + {bits} = /{new}.',
  'step.blockSize':
    'Vsako podomrežje ima {hostBits|one:# gostiteljski bit|two:# gostiteljska bita|few:# gostiteljske bite|other:# gostiteljskih bitov}, torej 2^{hostBits} = {size|one:# naslov|two:# naslova|few:# naslove|other:# naslovov}.',
  'step.nthSubnet':
    'Podomrežje št. 1 se začne pri {network}. Podomrežje št. {n} se začne {before} × {size} = {offset|one:# naslov|two:# naslova|few:# naslove|other:# naslovov} pozneje: {subnet}. V dvojiškem zapisu se spremenijo samo izposojeni biti podomrežja.',
  'step.vlsmSort': 'Razvrsti omrežja od največ do najmanj gostiteljev: {order}.',
  'step.vlsmPlace':
    '{name} potrebuje {hosts|one:# gostitelja|two:# gostitelja|few:# gostitelje|other:# gostiteljev}. Najmanjši blok z vsaj {hosts} + 2 naslovi ima {size|one:# naslov|two:# naslova|few:# naslove|other:# naslovov} (/{prefix}). Naslednji prosti naslov je {network}, zato {name} dobi {network}/{prefix}.',
  'step.v6Expand': 'Najprej zapiši naslov v polni obliki, tako da ima vsaka skupina 4 šestnajstiške števke (16 bitov): {expanded}',
  'step.v6PrefixWhole':
    '/{prefix} je natanko {groups|one:# skupina|two:# skupini|few:# skupine|other:# skupin} po 16 bitov. Obdrži {groups|one:prvo skupino|two:prvi # skupini|few:prve # skupine|other:prvih # skupin}, vse druge nastavi na 0.',
  'step.v6PrefixInGroup':
    '/{prefix} je {whole|one:# cela skupina|two:# celi skupini|few:# cele skupine|other:# celih skupin} (po 16 bitov) in še {keep|one:# bit|two:# bita|few:# biti|other:# bitov} skupine {group}. Obdrži {keep|one:prvi bit|two:prva # bita|few:prve # bite|other:prvih # bitov} skupine {group}, ostale bite te skupine nastavi na 0: {before} → {after}. Vse skupine za njo postanejo 0.',
  'step.v6DropZeros': 'V vsaki skupini odstrani vodilne ničle (skupina iz samih ničel postane 0): {result}',
  'step.v6DoubleColon':
    'Najdaljši niz ničelnih skupin ({length|one:# skupina|two:# skupini|few:# skupine|other:# skupin}, skupine {from}–{to}) zamenjaj z "::". Če sta dva niza enako dolga, uporabi prvega. "::" lahko uporabiš samo enkrat: {result}',
  'step.v6NoDoubleColon': 'Ni niza dveh ali več ničelnih skupin, zato "::" ne uporabimo.',
  'step.v6CountGroups':
    '{written|one:Zapisana je # skupina|two:Zapisani sta # skupini|few:Zapisane so # skupine|other:Zapisanih je # skupin}, zato "::" nadomešča 8 − {written} = {missing|one:# ničelno skupino|two:# ničelni skupini|few:# ničelne skupine|other:# ničelnih skupin}: {result}',
  'step.v6Pad': 'Vsako skupino dopolni z vodilnimi ničlami do 4 števk: {result}',
  'step.answer': 'Odgovor: {answer}',
}
