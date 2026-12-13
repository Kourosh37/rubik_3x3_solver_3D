/* cubejs 1.3.2 — embedded MIT-licensed two-phase solver.
Copyright (c) 2013-2017 Petri Lehtinen <petri@digip.org>
Copyright (c) 2018 Ludovic Fernandez

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

*/
(function() {
  // Centers
  var B, BL, BR, Cube, D, DB, DBL, DF, DFR, DL, DLF, DR, DRB, F, FL, FR, L, R, U, UB, UBR, UF, UFL, UL, ULB, UR, URF, centerColor, centerFacelet, cornerColor, cornerFacelet, edgeColor, edgeFacelet;

  [U, R, F, D, L, B] = [0, 1, 2, 3, 4, 5];

  // Corners
  [URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB] = [0, 1, 2, 3, 4, 5, 6, 7];

  // Edges
  [UR, UF, UL, UB, DR, DF, DL, DB, FR, FL, BL, BR] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  [centerFacelet, cornerFacelet, edgeFacelet] = (function() {
    var _B, _D, _F, _L, _R, _U;
    _U = function(x) {
      return x - 1;
    };
    _R = function(x) {
      return _U(9) + x;
    };
    _F = function(x) {
      return _R(9) + x;
    };
    _D = function(x) {
      return _F(9) + x;
    };
    _L = function(x) {
      return _D(9) + x;
    };
    _B = function(x) {
      return _L(9) + x;
    };
    return [
      // Centers
      [4,
      13,
      22,
      31,
      40,
      49],
      // Corners
      [[_U(9),
      _R(1),
      _F(3)],
      [_U(7),
      _F(1),
      _L(3)],
      [_U(1),
      _L(1),
      _B(3)],
      [_U(3),
      _B(1),
      _R(3)],
      [_D(3),
      _F(9),
      _R(7)],
      [_D(1),
      _L(9),
      _F(7)],
      [_D(7),
      _B(9),
      _L(7)],
      [_D(9),
      _R(9),
      _B(7)]],
      // Edges
      [[_U(6),
      _R(2)],
      [_U(8),
      _F(2)],
      [_U(4),
      _L(2)],
      [_U(2),
      _B(2)],
      [_D(6),
      _R(8)],
      [_D(2),
      _F(8)],
      [_D(4),
      _L(8)],
      [_D(8),
      _B(8)],
      [_F(6),
      _R(4)],
      [_F(4),
      _L(6)],
      [_B(6),
      _L(4)],
      [_B(4),
      _R(6)]]
    ];
  })();

  centerColor = ['U', 'R', 'F', 'D', 'L', 'B'];

  cornerColor = [['U', 'R', 'F'], ['U', 'F', 'L'], ['U', 'L', 'B'], ['U', 'B', 'R'], ['D', 'F', 'R'], ['D', 'L', 'F'], ['D', 'B', 'L'], ['D', 'R', 'B']];

  edgeColor = [['U', 'R'], ['U', 'F'], ['U', 'L'], ['U', 'B'], ['D', 'R'], ['D', 'F'], ['D', 'L'], ['D', 'B'], ['F', 'R'], ['F', 'L'], ['B', 'L'], ['B', 'R']];

  Cube = (function() {
    var faceNames, faceNums, parseAlg;

    class Cube {
      constructor(other) {
        var x;
        if (other != null) {
          this.init(other);
        } else {
          this.identity();
        }
        // For moves to avoid allocating new objects each time
        this.newCenter = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 5; x = ++k) {
            results.push(0);
          }
          return results;
        })();
        this.newCp = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 7; x = ++k) {
            results.push(0);
          }
          return results;
        })();
        this.newEp = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 11; x = ++k) {
            results.push(0);
          }
          return results;
        })();
        this.newCo = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 7; x = ++k) {
            results.push(0);
          }
          return results;
        })();
        this.newEo = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 11; x = ++k) {
            results.push(0);
          }
          return results;
        })();
      }

      init(state) {
        this.center = state.center.slice(0);
        this.co = state.co.slice(0);
        this.ep = state.ep.slice(0);
        this.cp = state.cp.slice(0);
        return this.eo = state.eo.slice(0);
      }

      identity() {
        var x;
        // Initialize to the identity cube
        this.center = [0, 1, 2, 3, 4, 5];
        this.cp = [0, 1, 2, 3, 4, 5, 6, 7];
        this.co = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 7; x = ++k) {
            results.push(0);
          }
          return results;
        })();
        this.ep = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
        return this.eo = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 11; x = ++k) {
            results.push(0);
          }
          return results;
        })();
      }

      toJSON() {
        return {
          center: this.center,
          cp: this.cp,
          co: this.co,
          ep: this.ep,
          eo: this.eo
        };
      }

      asString() {
        var corner, edge, i, k, l, m, n, o, ori, p, result;
        result = [];
        for (i = k = 0; k <= 5; i = ++k) {
          result[9 * i + 4] = centerColor[this.center[i]];
        }
        for (i = l = 0; l <= 7; i = ++l) {
          corner = this.cp[i];
          ori = this.co[i];
          for (n = m = 0; m <= 2; n = ++m) {
            result[cornerFacelet[i][(n + ori) % 3]] = cornerColor[corner][n];
          }
        }
        for (i = o = 0; o <= 11; i = ++o) {
          edge = this.ep[i];
          ori = this.eo[i];
          for (n = p = 0; p <= 1; n = ++p) {
            result[edgeFacelet[i][(n + ori) % 2]] = edgeColor[edge][n];
          }
        }
        return result.join('');
      }

      static fromString(str) {
        var col1, col2, cube, i, j, k, l, m, o, ori, p, q, r, ref;
        cube = new Cube;
        for (i = k = 0; k <= 5; i = ++k) {
          for (j = l = 0; l <= 5; j = ++l) {
            if (str[9 * i + 4] === centerColor[j]) {
              cube.center[i] = j;
            }
          }
        }
        for (i = m = 0; m <= 7; i = ++m) {
          for (ori = o = 0; o <= 2; ori = ++o) {
            if ((ref = str[cornerFacelet[i][ori]]) === 'U' || ref === 'D') {
              break;
            }
          }
          col1 = str[cornerFacelet[i][(ori + 1) % 3]];
          col2 = str[cornerFacelet[i][(ori + 2) % 3]];
          for (j = p = 0; p <= 7; j = ++p) {
            if (col1 === cornerColor[j][1] && col2 === cornerColor[j][2]) {
              cube.cp[i] = j;
              cube.co[i] = ori % 3;
            }
          }
        }
        for (i = q = 0; q <= 11; i = ++q) {
          for (j = r = 0; r <= 11; j = ++r) {
            if (str[edgeFacelet[i][0]] === edgeColor[j][0] && str[edgeFacelet[i][1]] === edgeColor[j][1]) {
              cube.ep[i] = j;
              cube.eo[i] = 0;
              break;
            }
            if (str[edgeFacelet[i][0]] === edgeColor[j][1] && str[edgeFacelet[i][1]] === edgeColor[j][0]) {
              cube.ep[i] = j;
              cube.eo[i] = 1;
              break;
            }
          }
        }
        return cube;
      }

      clone() {
        return new Cube(this.toJSON());
      }

      // A class method returning a new random cube
      static random() {
        return new Cube().randomize();
      }

      isSolved() {
        var c, cent, clone, e, k, l, m;
        clone = this.clone();
        clone.move(clone.upright());
        for (cent = k = 0; k <= 5; cent = ++k) {
          if (clone.center[cent] !== cent) {
            return false;
          }
        }
        for (c = l = 0; l <= 7; c = ++l) {
          if (clone.cp[c] !== c) {
            return false;
          }
          if (clone.co[c] !== 0) {
            return false;
          }
        }
        for (e = m = 0; m <= 11; e = ++m) {
          if (clone.ep[e] !== e) {
            return false;
          }
          if (clone.eo[e] !== 0) {
            return false;
          }
        }
        return true;
      }

      // Multiply this Cube with another Cube, restricted to centers.
      centerMultiply(other) {
        var from, k, to;
        for (to = k = 0; k <= 5; to = ++k) {
          from = other.center[to];
          this.newCenter[to] = this.center[from];
        }
        [this.center, this.newCenter] = [this.newCenter, this.center];
        return this;
      }

      // Multiply this Cube with another Cube, restricted to corners.
      cornerMultiply(other) {
        var from, k, to;
        for (to = k = 0; k <= 7; to = ++k) {
          from = other.cp[to];
          this.newCp[to] = this.cp[from];
          this.newCo[to] = (this.co[from] + other.co[to]) % 3;
        }
        [this.cp, this.newCp] = [this.newCp, this.cp];
        [this.co, this.newCo] = [this.newCo, this.co];
        return this;
      }

      // Multiply this Cube with another Cube, restricted to edges
      edgeMultiply(other) {
        var from, k, to;
        for (to = k = 0; k <= 11; to = ++k) {
          from = other.ep[to];
          this.newEp[to] = this.ep[from];
          this.newEo[to] = (this.eo[from] + other.eo[to]) % 2;
        }
        [this.ep, this.newEp] = [this.newEp, this.ep];
        [this.eo, this.newEo] = [this.newEo, this.eo];
        return this;
      }

      // Multiply this cube with another Cube
      multiply(other) {
        this.centerMultiply(other);
        this.cornerMultiply(other);
        this.edgeMultiply(other);
        return this;
      }

      move(arg) {
        var face, k, l, len, move, power, ref, ref1, x;
        ref = parseAlg(arg);
        for (k = 0, len = ref.length; k < len; k++) {
          move = ref[k];
          face = move / 3 | 0;
          power = move % 3;
          for (x = l = 0, ref1 = power; (0 <= ref1 ? l <= ref1 : l >= ref1); x = 0 <= ref1 ? ++l : --l) {
            this.multiply(Cube.moves[face]);
          }
        }
        return this;
      }

      upright() {
        var clone, i, j, k, l, result;
        clone = this.clone();
        result = [];
        for (i = k = 0; k <= 5; i = ++k) {
          if (clone.center[i] === F) {
            break;
          }
        }
        switch (i) {
          case D:
            result.push("x");
            break;
          case U:
            result.push("x'");
            break;
          case B:
            result.push("x2");
            break;
          case R:
            result.push("y");
            break;
          case L:
            result.push("y'");
        }
        if (result.length) {
          clone.move(result[0]);
        }
        for (j = l = 0; l <= 5; j = ++l) {
          if (clone.center[j] === U) {
            break;
          }
        }
        switch (j) {
          case L:
            result.push("z");
            break;
          case R:
            result.push("z'");
            break;
          case D:
            result.push("z2");
        }
        return result.join(' ');
      }

      static inverse(arg) {
        var face, k, len, move, power, result, str;
        result = (function() {
          var k, len, ref, results;
          ref = parseAlg(arg);
          results = [];
          for (k = 0, len = ref.length; k < len; k++) {
            move = ref[k];
            face = move / 3 | 0;
            power = move % 3;
            results.push(face * 3 + -(power - 1) + 1);
          }
          return results;
        })();
        result.reverse();
        if (typeof arg === 'string') {
          str = '';
          for (k = 0, len = result.length; k < len; k++) {
            move = result[k];
            face = move / 3 | 0;
            power = move % 3;
            str += faceNames[face];
            if (power === 1) {
              str += '2';
            } else if (power === 2) {
              str += "'";
            }
            str += ' ';
          }
          return str.substring(0, str.length - 1);
        } else if (arg.length != null) {
          return result;
        } else {
          return result[0];
        }
      }

    };

    Cube.prototype.randomize = (function() {
      var arePermutationsValid, generateValidRandomOrientation, generateValidRandomPermutation, getNumSwaps, isOrientationValid, randint, randomizeOrientation, result, shuffle;
      randint = function(min, max) {
        return min + Math.floor(Math.random() * (max - min + 1));
      };
      // Fisher-Yates shuffle adapted from https://stackoverflow.com/questions/2450954/how-to-randomize-shuffle-a-javascript-array
      shuffle = function(array) {
        var currentIndex, randomIndex, temporaryValue;
        currentIndex = array.length;
        // While there remain elements to shuffle...
        while (currentIndex !== 0) {
          // Pick a remaining element...
          randomIndex = randint(0, currentIndex - 1);
          currentIndex -= 1;
          // And swap it with the current element.
          temporaryValue = array[currentIndex];
          [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
        }
      };
      getNumSwaps = function(arr) {
        var cur, cycleLength, i, k, numSwaps, ref, seen, x;
        numSwaps = 0;
        seen = (function() {
          var k, ref, results;
          results = [];
          for (x = k = 0, ref = arr.length - 1; (0 <= ref ? k <= ref : k >= ref); x = 0 <= ref ? ++k : --k) {
            results.push(false);
          }
          return results;
        })();
        while (true) {
          // We compute the cycle decomposition
          cur = -1;
          for (i = k = 0, ref = arr.length - 1; (0 <= ref ? k <= ref : k >= ref); i = 0 <= ref ? ++k : --k) {
            if (!seen[i]) {
              cur = i;
              break;
            }
          }
          if (cur === -1) {
            break;
          }
          cycleLength = 0;
          while (!seen[cur]) {
            seen[cur] = true;
            cycleLength++;
            cur = arr[cur];
          }
          // A cycle is equivalent to cycleLength + 1 swaps
          numSwaps += cycleLength + 1;
        }
        return numSwaps;
      };
      arePermutationsValid = function(cp, ep) {
        var numSwaps;
        numSwaps = getNumSwaps(ep) + getNumSwaps(cp);
        return numSwaps % 2 === 0;
      };
      generateValidRandomPermutation = function(cp, ep) {
        // Each shuffle only takes around 12 operations and there's a 50%
        // chance of a valid permutation so it'll finish in very good time
        shuffle(ep);
        shuffle(cp);
        while (!arePermutationsValid(cp, ep)) {
          shuffle(ep);
          shuffle(cp);
        }
      };
      randomizeOrientation = function(arr, numOrientations) {
        var i, k, ori, ref;
        ori = 0;
        for (i = k = 0, ref = arr.length - 1; (0 <= ref ? k <= ref : k >= ref); i = 0 <= ref ? ++k : --k) {
          ori += (arr[i] = randint(0, numOrientations - 1));
        }
      };
      isOrientationValid = function(arr, numOrientations) {
        return arr.reduce(function(a, b) {
          return a + b;
        }) % numOrientations === 0;
      };
      generateValidRandomOrientation = function(co, eo) {
        // There is a 1/2 and 1/3 probably respectively of each of these
        // succeeding so the probability of them running 10 times before
        // success is already only 1% and only gets exponentially lower
        // and each generation is only in the 10s of operations which is nothing
        randomizeOrientation(co, 3);
        while (!isOrientationValid(co, 3)) {
          randomizeOrientation(co, 3);
        }
        randomizeOrientation(eo, 2);
        while (!isOrientationValid(eo, 2)) {
          randomizeOrientation(eo, 2);
        }
      };
      result = function() {
        generateValidRandomPermutation(this.cp, this.ep);
        generateValidRandomOrientation(this.co, this.eo);
        return this;
      };
      return result;
    })();

    Cube.moves = [
      {
        // U
        center: [0, 1, 2, 3, 4, 5],
        cp: [UBR,
      URF,
      UFL,
      ULB,
      DFR,
      DLF,
      DBL,
      DRB],
        co: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0],
        ep: [UB,
      UR,
      UF,
      UL,
      DR,
      DF,
      DL,
      DB,
      FR,
      FL,
      BL,
      BR],
        eo: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0]
      },
      {
        // R
        center: [0, 1, 2, 3, 4, 5],
        cp: [DFR,
      UFL,
      ULB,
      URF,
      DRB,
      DLF,
      DBL,
      UBR],
        co: [2,
      0,
      0,
      1,
      1,
      0,
      0,
      2],
        ep: [FR,
      UF,
      UL,
      UB,
      BR,
      DF,
      DL,
      DB,
      DR,
      FL,
      BL,
      UR],
        eo: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0]
      },
      {
        // F
        center: [0, 1, 2, 3, 4, 5],
        cp: [UFL,
      DLF,
      ULB,
      UBR,
      URF,
      DFR,
      DBL,
      DRB],
        co: [1,
      2,
      0,
      0,
      2,
      1,
      0,
      0],
        ep: [UR,
      FL,
      UL,
      UB,
      DR,
      FR,
      DL,
      DB,
      UF,
      DF,
      BL,
      BR],
        eo: [0,
      1,
      0,
      0,
      0,
      1,
      0,
      0,
      1,
      1,
      0,
      0]
      },
      {
        // D
        center: [0, 1, 2, 3, 4, 5],
        cp: [URF,
      UFL,
      ULB,
      UBR,
      DLF,
      DBL,
      DRB,
      DFR],
        co: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0],
        ep: [UR,
      UF,
      UL,
      UB,
      DF,
      DL,
      DB,
      DR,
      FR,
      FL,
      BL,
      BR],
        eo: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0]
      },
      {
        // L
        center: [0, 1, 2, 3, 4, 5],
        cp: [URF,
      ULB,
      DBL,
      UBR,
      DFR,
      UFL,
      DLF,
      DRB],
        co: [0,
      1,
      2,
      0,
      0,
      2,
      1,
      0],
        ep: [UR,
      UF,
      BL,
      UB,
      DR,
      DF,
      FL,
      DB,
      FR,
      UL,
      DL,
      BR],
        eo: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0]
      },
      {
        // B
        center: [0, 1, 2, 3, 4, 5],
        cp: [URF,
      UFL,
      UBR,
      DRB,
      DFR,
      DLF,
      ULB,
      DBL],
        co: [0,
      0,
      1,
      2,
      0,
      0,
      2,
      1],
        ep: [UR,
      UF,
      UL,
      BR,
      DR,
      DF,
      DL,
      BL,
      FR,
      FL,
      UB,
      DB],
        eo: [0,
      0,
      0,
      1,
      0,
      0,
      0,
      1,
      0,
      0,
      1,
      1]
      },
      {
        // E
        center: [U,
      F,
      L,
      D,
      B,
      R],
        cp: [URF,
      UFL,
      ULB,
      UBR,
      DFR,
      DLF,
      DBL,
      DRB],
        co: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0],
        ep: [UR,
      UF,
      UL,
      UB,
      DR,
      DF,
      DL,
      DB,
      FL,
      BL,
      BR,
      FR],
        eo: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      1]
      },
      {
        // M
        center: [B,
      R,
      U,
      F,
      L,
      D],
        cp: [URF,
      UFL,
      ULB,
      UBR,
      DFR,
      DLF,
      DBL,
      DRB],
        co: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0],
        ep: [UR,
      UB,
      UL,
      DB,
      DR,
      UF,
      DL,
      DF,
      FR,
      FL,
      BL,
      BR],
        eo: [0,
      1,
      0,
      1,
      0,
      1,
      0,
      1,
      0,
      0,
      0,
      0]
      },
      {
        // S
        center: [L,
      U,
      F,
      R,
      D,
      B],
        cp: [URF,
      UFL,
      ULB,
      UBR,
      DFR,
      DLF,
      DBL,
      DRB],
        co: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0],
        ep: [UL,
      UF,
      DL,
      UB,
      UR,
      DF,
      DR,
      DB,
      FR,
      FL,
      BL,
      BR],
        eo: [1,
      0,
      1,
      0,
      1,
      0,
      1,
      0,
      0,
      0,
      0,
      0]
      }
    ];

    faceNums = {
      U: 0,
      R: 1,
      F: 2,
      D: 3,
      L: 4,
      B: 5,
      E: 6,
      M: 7,
      S: 8,
      x: 9,
      y: 10,
      z: 11,
      u: 12,
      r: 13,
      f: 14,
      d: 15,
      l: 16,
      b: 17
    };

    faceNames = {
      0: 'U',
      1: 'R',
      2: 'F',
      3: 'D',
      4: 'L',
      5: 'B',
      6: 'E',
      7: 'M',
      8: 'S',
      9: 'x',
      10: 'y',
      11: 'z',
      12: 'u',
      13: 'r',
      14: 'f',
      15: 'd',
      16: 'l',
      17: 'b'
    };

    parseAlg = function(arg) {
      var k, len, move, part, power, ref, results;
      if (typeof arg === 'string') {
        ref = arg.split(/\s+/);
        // String
        results = [];
        for (k = 0, len = ref.length; k < len; k++) {
          part = ref[k];
          if (part.length === 0) {
            // First and last can be empty
            continue;
          }
          if (part.length > 2) {
            throw new Error(`Invalid move: ${part}`);
          }
          move = faceNums[part[0]];
          if (move === void 0) {
            throw new Error(`Invalid move: ${part}`);
          }
          if (part.length === 1) {
            power = 0;
          } else {
            if (part[1] === '2') {
              power = 1;
            } else if (part[1] === "'") {
              power = 2;
            } else {
              throw new Error(`Invalid move: ${part}`);
            }
          }
          results.push(move * 3 + power);
        }
        return results;
      } else if (arg.length != null) {
        // Already an array
        return arg;
      } else {
        // A single move
        return [arg];
      }
    };

    // x
    Cube.moves.push(new Cube().move("R M' L'").toJSON());

    // y
    Cube.moves.push(new Cube().move("U E' D'").toJSON());

    // z
    Cube.moves.push(new Cube().move("F S B'").toJSON());

    // u
    Cube.moves.push(new Cube().move("U E'").toJSON());

    // r
    Cube.moves.push(new Cube().move("R M'").toJSON());

    // f
    Cube.moves.push(new Cube().move("F S").toJSON());

    // d
    Cube.moves.push(new Cube().move("D E").toJSON());

    // l
    Cube.moves.push(new Cube().move("L M").toJSON());

    // b
    Cube.moves.push(new Cube().move("B S'").toJSON());

    return Cube;

  }).call(this);

  //# Globals
  if (typeof module !== "undefined" && module !== null) {
    module.exports = Cube;
  } else {
    this.Cube = Cube;
  }

}).call(this);
(function() {
  var B, BL, BR, Cnk, Cube, D, DB, DBL, DF, DFR, DL, DLF, DR, DRB, F, FL, FR, Include, L, N_FLIP, N_FRtoBR, N_PARITY, N_SLICE1, N_SLICE2, N_TWIST, N_UBtoDF, N_URFtoDLF, N_URtoDF, N_URtoUL, R, U, UB, UBR, UF, UFL, UL, ULB, UR, URF, allMoves1, allMoves2, computeMoveTable, computePruningTable, faceNames, faceNums, factorial, key, max, mergeURtoDF, moveTableParams, nextMoves1, nextMoves2, permutationIndex, pruning, pruningTableParams, rotateLeft, rotateRight, value,
    indexOf = [].indexOf;

  Cube = this.Cube || require('./cube');

  // Centers
  [U, R, F, D, L, B] = [0, 1, 2, 3, 4, 5];

  // Corners
  [URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB] = [0, 1, 2, 3, 4, 5, 6, 7];

  // Edges
  [UR, UF, UL, UB, DR, DF, DL, DB, FR, FL, BL, BR] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  //# Helpers

  // n choose k, i.e. the binomial coeffiecient
  Cnk = function(n, k) {
    var i, j, s;
    if (n < k) {
      return 0;
    }
    if (k > n / 2) {
      k = n - k;
    }
    s = 1;
    i = n;
    j = 1;
    while (i !== n - k) {
      s *= i;
      s /= j;
      i--;
      j++;
    }
    return s;
  };

  // n!
  factorial = function(n) {
    var f, i, m, ref;
    f = 1;
    for (i = m = 2, ref = n; (2 <= ref ? m <= ref : m >= ref); i = 2 <= ref ? ++m : --m) {
      f *= i;
    }
    return f;
  };

  // Maximum of two values
  max = function(a, b) {
    if (a > b) {
      return a;
    } else {
      return b;
    }
  };

  // Rotate elements between l and r left by one place
  rotateLeft = function(array, l, r) {
    var i, m, ref, ref1, tmp;
    tmp = array[l];
    for (i = m = ref = l, ref1 = r - 1; (ref <= ref1 ? m <= ref1 : m >= ref1); i = ref <= ref1 ? ++m : --m) {
      array[i] = array[i + 1];
    }
    return array[r] = tmp;
  };

  // Rotate elements between l and r right by one place
  rotateRight = function(array, l, r) {
    var i, m, ref, ref1, tmp;
    tmp = array[r];
    for (i = m = ref = r, ref1 = l + 1; (ref <= ref1 ? m <= ref1 : m >= ref1); i = ref <= ref1 ? ++m : --m) {
      array[i] = array[i - 1];
    }
    return array[l] = tmp;
  };

  // Generate a function that computes permutation indices.

  // The permutation index actually encodes two indices: Combination,
  // i.e. positions of the cubies start..end (A) and their respective
  // permutation (B). The maximum value for B is

  //   maxB = (end - start + 1)!

  // and the index is A * maxB + B
  permutationIndex = function(context, start, end, fromEnd = false) {
    var i, maxAll, maxB, maxOur, our, permName;
    maxOur = end - start;
    maxB = factorial(maxOur + 1);
    if (context === 'corners') {
      maxAll = 7;
      permName = 'cp';
    } else {
      maxAll = 11;
      permName = 'ep';
    }
    our = (function() {
      var m, ref, results;
      results = [];
      for (i = m = 0, ref = maxOur; (0 <= ref ? m <= ref : m >= ref); i = 0 <= ref ? ++m : --m) {
        results.push(0);
      }
      return results;
    })();
    return function(index) {
      var a, b, c, j, k, m, o, p, perm, q, ref, ref1, ref10, ref2, ref3, ref4, ref5, ref6, ref7, ref8, ref9, t, u, w, x, y, z;
      if (index != null) {
        for (i = m = 0, ref = maxOur; (0 <= ref ? m <= ref : m >= ref); i = 0 <= ref ? ++m : --m) {
          // Reset our to [start..end]
          our[i] = i + start;
        }
        b = index % maxB; // permutation
        a = index / maxB | 0; // combination
        
        // Invalidate all edges
        perm = this[permName];
        for (i = o = 0, ref1 = maxAll; (0 <= ref1 ? o <= ref1 : o >= ref1); i = 0 <= ref1 ? ++o : --o) {
          perm[i] = -1;
        }
// Generate permutation from index b
        for (j = p = 1, ref2 = maxOur; (1 <= ref2 ? p <= ref2 : p >= ref2); j = 1 <= ref2 ? ++p : --p) {
          k = b % (j + 1);
          b = b / (j + 1) | 0;
          // TODO: Implement rotateRightBy(our, 0, j, k)
          while (k > 0) {
            rotateRight(our, 0, j);
            k--;
          }
        }
        // Generate combination and set our edges
        x = maxOur;
        if (fromEnd) {
          for (j = q = 0, ref3 = maxAll; (0 <= ref3 ? q <= ref3 : q >= ref3); j = 0 <= ref3 ? ++q : --q) {
            c = Cnk(maxAll - j, x + 1);
            if (a - c >= 0) {
              perm[j] = our[maxOur - x];
              a -= c;
              x--;
            }
          }
        } else {
          for (j = t = ref4 = maxAll; (ref4 <= 0 ? t <= 0 : t >= 0); j = ref4 <= 0 ? ++t : --t) {
            c = Cnk(j, x + 1);
            if (a - c >= 0) {
              perm[j] = our[x];
              a -= c;
              x--;
            }
          }
        }
        return this;
      } else {
        perm = this[permName];
        for (i = u = 0, ref5 = maxOur; (0 <= ref5 ? u <= ref5 : u >= ref5); i = 0 <= ref5 ? ++u : --u) {
          our[i] = -1;
        }
        a = b = x = 0;
        // Compute the index a < ((maxAll + 1) choose (maxOur + 1)) and
        // the permutation
        if (fromEnd) {
          for (j = w = ref6 = maxAll; (ref6 <= 0 ? w <= 0 : w >= 0); j = ref6 <= 0 ? ++w : --w) {
            if ((start <= (ref7 = perm[j]) && ref7 <= end)) {
              a += Cnk(maxAll - j, x + 1);
              our[maxOur - x] = perm[j];
              x++;
            }
          }
        } else {
          for (j = y = 0, ref8 = maxAll; (0 <= ref8 ? y <= ref8 : y >= ref8); j = 0 <= ref8 ? ++y : --y) {
            if ((start <= (ref9 = perm[j]) && ref9 <= end)) {
              a += Cnk(j, x + 1);
              our[x] = perm[j];
              x++;
            }
          }
        }
// Compute the index b < (maxOur + 1)! for the permutation
        for (j = z = ref10 = maxOur; (ref10 <= 0 ? z <= 0 : z >= 0); j = ref10 <= 0 ? ++z : --z) {
          k = 0;
          while (our[j] !== start + j) {
            rotateLeft(our, 0, j);
            k++;
          }
          b = (j + 1) * b + k;
        }
        return a * maxB + b;
      }
    };
  };

  Include = {
    // The twist of the 8 corners, 0 <= twist < 3^7. The orientation of
    // the DRB corner is fully determined by the orientation of the other
    // corners.
    twist: function(twist) {
      var i, m, o, ori, parity, v;
      if (twist != null) {
        parity = 0;
        for (i = m = 6; m >= 0; i = --m) {
          ori = twist % 3;
          twist = (twist / 3) | 0;
          this.co[i] = ori;
          parity += ori;
        }
        this.co[7] = (3 - parity % 3) % 3;
        return this;
      } else {
        v = 0;
        for (i = o = 0; o <= 6; i = ++o) {
          v = 3 * v + this.co[i];
        }
        return v;
      }
    },
    // The flip of the 12 edges, 0 <= flip < 2^11. The orientation of the
    // BR edge is fully determined by the orientation of the other edges.
    flip: function(flip) {
      var i, m, o, ori, parity, v;
      if (flip != null) {
        parity = 0;
        for (i = m = 10; m >= 0; i = --m) {
          ori = flip % 2;
          flip = flip / 2 | 0;
          this.eo[i] = ori;
          parity += ori;
        }
        this.eo[11] = (2 - parity % 2) % 2;
        return this;
      } else {
        v = 0;
        for (i = o = 0; o <= 10; i = ++o) {
          v = 2 * v + this.eo[i];
        }
        return v;
      }
    },
    // Parity of the corner permutation
    cornerParity: function() {
      var i, j, m, o, ref, ref1, ref2, ref3, s;
      s = 0;
      for (i = m = ref = DRB, ref1 = URF + 1; (ref <= ref1 ? m <= ref1 : m >= ref1); i = ref <= ref1 ? ++m : --m) {
        for (j = o = ref2 = i - 1, ref3 = URF; (ref2 <= ref3 ? o <= ref3 : o >= ref3); j = ref2 <= ref3 ? ++o : --o) {
          if (this.cp[j] > this.cp[i]) {
            s++;
          }
        }
      }
      return s % 2;
    },
    // Parity of the edges permutation. Parity of corners and edges are
    // the same if the cube is solvable.
    edgeParity: function() {
      var i, j, m, o, ref, ref1, ref2, ref3, s;
      s = 0;
      for (i = m = ref = BR, ref1 = UR + 1; (ref <= ref1 ? m <= ref1 : m >= ref1); i = ref <= ref1 ? ++m : --m) {
        for (j = o = ref2 = i - 1, ref3 = UR; (ref2 <= ref3 ? o <= ref3 : o >= ref3); j = ref2 <= ref3 ? ++o : --o) {
          if (this.ep[j] > this.ep[i]) {
            s++;
          }
        }
      }
      return s % 2;
    },
    // Permutation of the six corners URF, UFL, ULB, UBR, DFR, DLF
    URFtoDLF: permutationIndex('corners', URF, DLF),
    // Permutation of the three edges UR, UF, UL
    URtoUL: permutationIndex('edges', UR, UL),
    // Permutation of the three edges UB, DR, DF
    UBtoDF: permutationIndex('edges', UB, DF),
    // Permutation of the six edges UR, UF, UL, UB, DR, DF
    URtoDF: permutationIndex('edges', UR, DF),
    // Permutation of the equator slice edges FR, FL, BL and BR
    FRtoBR: permutationIndex('edges', FR, BR, true)
  };

  for (key in Include) {
    value = Include[key];
    Cube.prototype[key] = value;
  }

  computeMoveTable = function(context, coord, size) {
    var apply, cube, i, inner, j, k, m, move, o, p, ref, results;
    // Loop through all valid values for the coordinate, setting cube's
    // state in each iteration. Then apply each of the 18 moves to the
    // cube, and compute the resulting coordinate.
    apply = context === 'corners' ? 'cornerMultiply' : 'edgeMultiply';
    cube = new Cube;
    results = [];
    for (i = m = 0, ref = size - 1; (0 <= ref ? m <= ref : m >= ref); i = 0 <= ref ? ++m : --m) {
      cube[coord](i);
      inner = [];
      for (j = o = 0; o <= 5; j = ++o) {
        move = Cube.moves[j];
        for (k = p = 0; p <= 2; k = ++p) {
          cube[apply](move);
          inner.push(cube[coord]());
        }
        // 4th face turn restores the cube
        cube[apply](move);
      }
      results.push(inner);
    }
    return results;
  };

  // Because we only have the phase 2 URtoDF coordinates, we need to
  // merge the URtoUL and UBtoDF coordinates to URtoDF in the beginning
  // of phase 2.
  mergeURtoDF = (function() {
    var a, b;
    a = new Cube;
    b = new Cube;
    return function(URtoUL, UBtoDF) {
      var i, m;
      // Collisions can be found because unset are set to -1
      a.URtoUL(URtoUL);
      b.UBtoDF(UBtoDF);
      for (i = m = 0; m <= 7; i = ++m) {
        if (a.ep[i] !== -1) {
          if (b.ep[i] !== -1) {
            return -1; // collision
          } else {
            b.ep[i] = a.ep[i];
          }
        }
      }
      return b.URtoDF();
    };
  })();

  N_TWIST = 2187; // 3^7 corner orientations

  N_FLIP = 2048; // 2^11 possible edge flips

  N_PARITY = 2; // 2 possible parities

  N_FRtoBR = 11880; // 12!/(12-4)! permutations of FR..BR edges

  N_SLICE1 = 495; // (12 choose 4) possible positions of FR..BR edges

  N_SLICE2 = 24; // 4! permutations of FR..BR edges in phase 2

  N_URFtoDLF = 20160; // 8!/(8-6)! permutations of URF..DLF corners

  
  // The URtoDF move table is only computed for phase 2 because the full
  // table would have >650000 entries
  N_URtoDF = 20160; // 8!/(8-6)! permutation of UR..DF edges in phase 2

  N_URtoUL = 1320; // 12!/(12-3)! permutations of UR..UL edges

  N_UBtoDF = 1320; // 12!/(12-3)! permutations of UB..DF edges

  
  // The move table for parity is so small that it's included here
  Cube.moveTables = {
    parity: [[1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]],
    twist: null,
    flip: null,
    FRtoBR: null,
    URFtoDLF: null,
    URtoDF: null,
    URtoUL: null,
    UBtoDF: null,
    mergeURtoDF: null
  };

  // Other move tables are computed on the fly
  moveTableParams = {
    // name: [scope, size]
    twist: ['corners', N_TWIST],
    flip: ['edges', N_FLIP],
    FRtoBR: ['edges', N_FRtoBR],
    URFtoDLF: ['corners', N_URFtoDLF],
    URtoDF: ['edges', N_URtoDF],
    URtoUL: ['edges', N_URtoUL],
    UBtoDF: ['edges', N_UBtoDF],
    mergeURtoDF: []
  };

  Cube.computeMoveTables = function(...tables) {
    var len, m, name, scope, size, tableName;
    if (tables.length === 0) {
      tables = (function() {
        var results;
        results = [];
        for (name in moveTableParams) {
          results.push(name);
        }
        return results;
      })();
    }
    for (m = 0, len = tables.length; m < len; m++) {
      tableName = tables[m];
      if (this.moveTables[tableName] !== null) {
        // Already computed
        continue;
      }
      if (tableName === 'mergeURtoDF') {
        this.moveTables.mergeURtoDF = (function() {
          var UBtoDF, URtoUL, o, results;
          results = [];
          for (URtoUL = o = 0; o <= 335; URtoUL = ++o) {
            results.push((function() {
              var p, results1;
              results1 = [];
              for (UBtoDF = p = 0; p <= 335; UBtoDF = ++p) {
                results1.push(mergeURtoDF(URtoUL, UBtoDF));
              }
              return results1;
            })());
          }
          return results;
        })();
      } else {
        [scope, size] = moveTableParams[tableName];
        this.moveTables[tableName] = computeMoveTable(scope, tableName, size);
      }
    }
    return this;
  };

  // Phase 1: All moves are valid
  allMoves1 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

  // The list of next valid phase 1 moves when the given face was turned
  // in the last move
  nextMoves1 = (function() {
    var face, lastFace, m, next, o, p, power, results;
    results = [];
    for (lastFace = m = 0; m <= 5; lastFace = ++m) {
      next = [];
// Don't allow commuting moves, e.g. U U'. Also make sure that
// opposite faces are always moved in the same order, i.e. allow
// U D but no D U. This avoids sequences like U D U'.
      for (face = o = 0; o <= 5; face = ++o) {
        if (face !== lastFace && face !== lastFace - 3) {
// single, double or inverse move
          for (power = p = 0; p <= 2; power = ++p) {
            next.push(face * 3 + power);
          }
        }
      }
      results.push(next);
    }
    return results;
  })();

  // Phase 2: Double moves of all faces plus quarter moves of U and D
  allMoves2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];

  nextMoves2 = (function() {
    var face, lastFace, len, m, next, o, p, power, powers, results;
    results = [];
    for (lastFace = m = 0; m <= 5; lastFace = ++m) {
      next = [];
      for (face = o = 0; o <= 5; face = ++o) {
        if (!(face !== lastFace && face !== lastFace - 3)) {
          continue;
        }
        // Allow all moves of U and D and double moves of others
        powers = face === 0 || face === 3 ? [0, 1, 2] : [1];
        for (p = 0, len = powers.length; p < len; p++) {
          power = powers[p];
          next.push(face * 3 + power);
        }
      }
      results.push(next);
    }
    return results;
  })();

  // 8 values are encoded in one number
  pruning = function(table, index, value) {
    var pos, shift, slot;
    pos = index % 8;
    slot = index >> 3;
    shift = pos << 2;
    if (value != null) {
      // Set
      table[slot] &= ~(0xF << shift);
      table[slot] |= value << shift;
      return value;
    } else {
      // Get
      return (table[slot] & (0xF << shift)) >>> shift;
    }
  };

  computePruningTable = function(phase, size, currentCoords, nextIndex) {
    var current, depth, done, index, len, m, move, moves, next, o, ref, table, x;
    // Initialize all values to 0xF
    table = (function() {
      var m, ref, results;
      results = [];
      for (x = m = 0, ref = Math.ceil(size / 8) - 1; (0 <= ref ? m <= ref : m >= ref); x = 0 <= ref ? ++m : --m) {
        results.push(0xFFFFFFFF);
      }
      return results;
    })();
    if (phase === 1) {
      moves = allMoves1;
    } else {
      moves = allMoves2;
    }
    depth = 0;
    pruning(table, 0, depth);
    done = 1;
    // In each iteration, take each state found in the previous depth and
    // compute the next state. Stop when all states have been assigned a
    // depth.
    while (done !== size) {
      for (index = m = 0, ref = size - 1; (0 <= ref ? m <= ref : m >= ref); index = 0 <= ref ? ++m : --m) {
        if (!(pruning(table, index) === depth)) {
          continue;
        }
        current = currentCoords(index);
        for (o = 0, len = moves.length; o < len; o++) {
          move = moves[o];
          next = nextIndex(current, move);
          if (pruning(table, next) === 0xF) {
            pruning(table, next, depth + 1);
            done++;
          }
        }
      }
      depth++;
    }
    return table;
  };

  Cube.pruningTables = {
    sliceTwist: null,
    sliceFlip: null,
    sliceURFtoDLFParity: null,
    sliceURtoDFParity: null
  };

  pruningTableParams = {
    // name: [phase, size, currentCoords, nextIndex]
    sliceTwist: [
      1,
      N_SLICE1 * N_TWIST,
      function(index) {
        return [index % N_SLICE1,
      index / N_SLICE1 | 0];
      },
      function(current,
      move) {
        var newSlice,
      newTwist,
      slice,
      twist;
        [slice,
      twist] = current;
        newSlice = Cube.moveTables.FRtoBR[slice * 24][move] / 24 | 0;
        newTwist = Cube.moveTables.twist[twist][move];
        return newTwist * N_SLICE1 + newSlice;
      }
    ],
    sliceFlip: [
      1,
      N_SLICE1 * N_FLIP,
      function(index) {
        return [index % N_SLICE1,
      index / N_SLICE1 | 0];
      },
      function(current,
      move) {
        var flip,
      newFlip,
      newSlice,
      slice;
        [slice,
      flip] = current;
        newSlice = Cube.moveTables.FRtoBR[slice * 24][move] / 24 | 0;
        newFlip = Cube.moveTables.flip[flip][move];
        return newFlip * N_SLICE1 + newSlice;
      }
    ],
    sliceURFtoDLFParity: [
      2,
      N_SLICE2 * N_URFtoDLF * N_PARITY,
      function(index) {
        return [index % 2,
      (index / 2 | 0) % N_SLICE2,
      (index / 2 | 0) / N_SLICE2 | 0];
      },
      function(current,
      move) {
        var URFtoDLF,
      newParity,
      newSlice,
      newURFtoDLF,
      parity,
      slice;
        [parity,
      slice,
      URFtoDLF] = current;
        newParity = Cube.moveTables.parity[parity][move];
        newSlice = Cube.moveTables.FRtoBR[slice][move];
        newURFtoDLF = Cube.moveTables.URFtoDLF[URFtoDLF][move];
        return (newURFtoDLF * N_SLICE2 + newSlice) * 2 + newParity;
      }
    ],
    sliceURtoDFParity: [
      2,
      N_SLICE2 * N_URtoDF * N_PARITY,
      function(index) {
        return [index % 2,
      (index / 2 | 0) % N_SLICE2,
      (index / 2 | 0) / N_SLICE2 | 0];
      },
      function(current,
      move) {
        var URtoDF,
      newParity,
      newSlice,
      newURtoDF,
      parity,
      slice;
        [parity,
      slice,
      URtoDF] = current;
        newParity = Cube.moveTables.parity[parity][move];
        newSlice = Cube.moveTables.FRtoBR[slice][move];
        newURtoDF = Cube.moveTables.URtoDF[URtoDF][move];
        return (newURtoDF * N_SLICE2 + newSlice) * 2 + newParity;
      }
    ]
  };

  Cube.computePruningTables = function(...tables) {
    var len, m, name, params, tableName;
    if (tables.length === 0) {
      tables = (function() {
        var results;
        results = [];
        for (name in pruningTableParams) {
          results.push(name);
        }
        return results;
      })();
    }
    for (m = 0, len = tables.length; m < len; m++) {
      tableName = tables[m];
      if (this.pruningTables[tableName] !== null) {
        // Already computed
        continue;
      }
      params = pruningTableParams[tableName];
      this.pruningTables[tableName] = computePruningTable(...params);
    }
    return this;
  };

  Cube.initSolver = function() {
    Cube.computeMoveTables();
    return Cube.computePruningTables();
  };

  Cube.prototype.solveUpright = function(maxDepth = 22) {
    var State, freeStates, moveNames, phase1, phase1search, phase2, phase2search, solution, state, x;
    // Names for all moves, i.e. U, U2, U', F, F2, ...
    moveNames = (function() {
      var face, faceName, m, o, power, powerName, result;
      faceName = ['U', 'R', 'F', 'D', 'L', 'B'];
      powerName = ['', '2', "'"];
      result = [];
      for (face = m = 0; m <= 5; face = ++m) {
        for (power = o = 0; o <= 2; power = ++o) {
          result.push(faceName[face] + powerName[power]);
        }
      }
      return result;
    })();
    State = class State {
      constructor(cube) {
        this.parent = null;
        this.lastMove = null;
        this.depth = 0;
        if (cube) {
          this.init(cube);
        }
      }

      init(cube) {
        // Phase 1 coordinates
        this.flip = cube.flip();
        this.twist = cube.twist();
        this.slice = cube.FRtoBR() / N_SLICE2 | 0;
        // Phase 2 coordinates
        this.parity = cube.cornerParity();
        this.URFtoDLF = cube.URFtoDLF();
        this.FRtoBR = cube.FRtoBR();
        // These are later merged to URtoDF when phase 2 begins
        this.URtoUL = cube.URtoUL();
        this.UBtoDF = cube.UBtoDF();
        return this;
      }

      solution() {
        if (this.parent) {
          return this.parent.solution() + moveNames[this.lastMove] + ' ';
        } else {
          return '';
        }
      }

      //# Helpers
      move(table, index, move) {
        return Cube.moveTables[table][index][move];
      }

      pruning(table, index) {
        return pruning(Cube.pruningTables[table], index);
      }

      //# Phase 1

      // Return the next valid phase 1 moves for this state
      moves1() {
        if (this.lastMove !== null) {
          return nextMoves1[this.lastMove / 3 | 0];
        } else {
          return allMoves1;
        }
      }

      // Compute the minimum number of moves to the end of phase 1
      minDist1() {
        var d1, d2;
        // The maximum number of moves to the end of phase 1 wrt. the
        // combination flip and slice coordinates only
        d1 = this.pruning('sliceFlip', N_SLICE1 * this.flip + this.slice);
        // The combination of twist and slice coordinates
        d2 = this.pruning('sliceTwist', N_SLICE1 * this.twist + this.slice);
        // The true minimal distance is the maximum of these two
        return max(d1, d2);
      }

      // Compute the next phase 1 state for the given move
      next1(move) {
        var next;
        next = freeStates.pop();
        next.parent = this;
        next.lastMove = move;
        next.depth = this.depth + 1;
        next.flip = this.move('flip', this.flip, move);
        next.twist = this.move('twist', this.twist, move);
        next.slice = this.move('FRtoBR', this.slice * 24, move) / 24 | 0;
        return next;
      }

      //# Phase 2

      // Return the next valid phase 2 moves for this state
      moves2() {
        if (this.lastMove !== null) {
          return nextMoves2[this.lastMove / 3 | 0];
        } else {
          return allMoves2;
        }
      }

      // Compute the minimum number of moves to the solved cube
      minDist2() {
        var d1, d2, index1, index2;
        index1 = (N_SLICE2 * this.URtoDF + this.FRtoBR) * N_PARITY + this.parity;
        d1 = this.pruning('sliceURtoDFParity', index1);
        index2 = (N_SLICE2 * this.URFtoDLF + this.FRtoBR) * N_PARITY + this.parity;
        d2 = this.pruning('sliceURFtoDLFParity', index2);
        return max(d1, d2);
      }

      // Initialize phase 2 coordinates
      init2(top = true) {
        if (this.parent === null) {
          return;
        }
        // For other states, the phase 2 state is computed based on
        // parent's state.
        // Already assigned for the initial state
        this.parent.init2(false);
        this.URFtoDLF = this.move('URFtoDLF', this.parent.URFtoDLF, this.lastMove);
        this.FRtoBR = this.move('FRtoBR', this.parent.FRtoBR, this.lastMove);
        this.parity = this.move('parity', this.parent.parity, this.lastMove);
        this.URtoUL = this.move('URtoUL', this.parent.URtoUL, this.lastMove);
        this.UBtoDF = this.move('UBtoDF', this.parent.UBtoDF, this.lastMove);
        if (top) {
          // This is the initial phase 2 state. Get the URtoDF coordinate
          // by merging URtoUL and UBtoDF
          return this.URtoDF = this.move('mergeURtoDF', this.URtoUL, this.UBtoDF);
        }
      }

      // Compute the next phase 2 state for the given move
      next2(move) {
        var next;
        next = freeStates.pop();
        next.parent = this;
        next.lastMove = move;
        next.depth = this.depth + 1;
        next.URFtoDLF = this.move('URFtoDLF', this.URFtoDLF, move);
        next.FRtoBR = this.move('FRtoBR', this.FRtoBR, move);
        next.parity = this.move('parity', this.parity, move);
        next.URtoDF = this.move('URtoDF', this.URtoDF, move);
        return next;
      }

    };
    solution = null;
    phase1search = function(state) {
      var depth, m, ref, results;
      depth = 0;
      results = [];
      for (depth = m = 1, ref = maxDepth; (1 <= ref ? m <= ref : m >= ref); depth = 1 <= ref ? ++m : --m) {
        phase1(state, depth);
        if (solution !== null) {
          break;
        }
        results.push(depth++);
      }
      return results;
    };
    phase1 = function(state, depth) {
      var len, m, move, next, ref, ref1, results;
      if (depth === 0) {
        if (state.minDist1() === 0) {
          // Make sure we don't start phase 2 with a phase 2 move as the
          // last move in phase 1, because phase 2 would then repeat the
          // same move.
          if (state.lastMove === null || (ref = state.lastMove, indexOf.call(allMoves2, ref) < 0)) {
            return phase2search(state);
          }
        }
      } else if (depth > 0) {
        if (state.minDist1() <= depth) {
          ref1 = state.moves1();
          results = [];
          for (m = 0, len = ref1.length; m < len; m++) {
            move = ref1[m];
            next = state.next1(move);
            phase1(next, depth - 1);
            freeStates.push(next);
            if (solution !== null) {
              break;
            } else {
              results.push(void 0);
            }
          }
          return results;
        }
      }
    };
    phase2search = function(state) {
      var depth, m, ref, results;
      // Initialize phase 2 coordinates
      state.init2();
      results = [];
      for (depth = m = 1, ref = maxDepth - state.depth; (1 <= ref ? m <= ref : m >= ref); depth = 1 <= ref ? ++m : --m) {
        phase2(state, depth);
        if (solution !== null) {
          break;
        }
        results.push(depth++);
      }
      return results;
    };
    phase2 = function(state, depth) {
      var len, m, move, next, ref, results;
      if (depth === 0) {
        if (state.minDist2() === 0) {
          return solution = state.solution();
        }
      } else if (depth > 0) {
        if (state.minDist2() <= depth) {
          ref = state.moves2();
          results = [];
          for (m = 0, len = ref.length; m < len; m++) {
            move = ref[m];
            next = state.next2(move);
            phase2(next, depth - 1);
            freeStates.push(next);
            if (solution !== null) {
              break;
            } else {
              results.push(void 0);
            }
          }
          return results;
        }
      }
    };
    freeStates = (function() {
      var m, ref, results;
      results = [];
      for (x = m = 0, ref = maxDepth + 1; (0 <= ref ? m <= ref : m >= ref); x = 0 <= ref ? ++m : --m) {
        results.push(new State);
      }
      return results;
    })();
    state = freeStates.pop().init(this);
    phase1search(state);
    freeStates.push(state);
    // Trim the trailing space
    if (solution.length > 0) {
      solution = solution.substring(0, solution.length - 1);
    }
    return solution;
  };

  faceNums = {
    U: 0,
    R: 1,
    F: 2,
    D: 3,
    L: 4,
    B: 5
  };

  faceNames = {
    0: 'U',
    1: 'R',
    2: 'F',
    3: 'D',
    4: 'L',
    5: 'B'
  };

  Cube.prototype.solve = function(maxDepth = 22) {
    var clone, len, m, move, ref, rotation, solution, upright, uprightSolution;
    clone = this.clone();
    upright = clone.upright();
    clone.move(upright);
    rotation = new Cube().move(upright).center;
    uprightSolution = clone.solveUpright(maxDepth);
    solution = [];
    ref = uprightSolution.split(' ');
    for (m = 0, len = ref.length; m < len; m++) {
      move = ref[m];
      solution.push(faceNames[rotation[faceNums[move[0]]]]);
      if (move.length > 1) {
        solution[solution.length - 1] += move[1];
      }
    }
    return solution.join(' ');
  };

  Cube.scramble = function() {
    return Cube.inverse(Cube.random().solve());
  };

}).call(this);

/* Cubiq: color editor, 3-D turn engine, and application UI. */
(() => {
  "use strict";
  const ORDER = "URFDLB", FACE_ORDER = "FRBLUD";
  const NAMES = {F:"FRONT",R:"RIGHT",B:"BACK",L:"LEFT",U:"UP",D:"DOWN"};
  const FACE_LABELS = {F:"Front",R:"Right",B:"Back",L:"Left",U:"Up",D:"Down"};
  const NEIGHBORS = {F:"URDL",R:"UBDF",B:"ULDR",L:"UFDB",U:"BRFL",D:"FRBL"};
  const COLORS = {
    r:{name:"Red",hex:"#eb454c",ink:"#fff"},
    o:{name:"Orange",hex:"#fa963b",ink:"#251909"},
    y:{name:"Yellow",hex:"#ffda4b",ink:"#26200a"},
    g:{name:"Green",hex:"#37c77a",ink:"#092817"},
    b:{name:"Blue",hex:"#438bfa",ink:"#fff"},
    w:{name:"White",hex:"#f0f3f8",ink:"#18202c"}
  };
  const COLOR_IDS = Object.keys(COLORS);
  const DEFAULT_MAP = {U:"y",R:"r",F:"g",D:"w",L:"o",B:"b"};
  const SOLVED = [...ORDER].map(f=>f.repeat(9)).join("");
  const DEMO = new Cube().move("R U R' F2 D L2 B").asString();
  const blankCube = () => Object.fromEntries([...ORDER].map(f=>[f,Array(9).fill(null)]));
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const colorHex = c => COLORS[c]?.hex || "#344055";
  const sum = a => a.reduce((x,y)=>x+y,0);
  const normal = {R:[1,0,0],L:[-1,0,0],U:[0,1,0],D:[0,-1,0],F:[0,0,1],B:[0,0,-1]};
  const FACE_VIEWS = {F:[-.18,.22],R:[-1.40,.25],L:[1.40,.25],B:[Math.PI-.18,.23],U:[-.25,1.32],D:[-.25,-1.32]};
  const moveAxis = {R:[0,1],L:[0,-1],U:[1,1],D:[1,-1],F:[2,1],B:[2,-1]};
  const keyOf = p=>p.join(",");
  const same = (a,b)=>a.every((v,i)=>v===b[i]);
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const inverse = m=>m.endsWith("2")?m:m.endsWith("'")?m[0]:m+"'";
  const parity = arr => {let p=0;for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++)if(arr[i]>arr[j])p^=1;return p;};
  const isPermutation = (arr,n) => arr.length===n && arr.every(v=>Number.isInteger(v)&&v>=0&&v<n) && new Set(arr).size===n;

  // Validate a physical cube before running the two-phase solver.
  function verifyEncoded(encoded) {
    if (typeof encoded!=="string" || encoded.length!==54 ||
        [...ORDER].some((f,i)=>encoded[i*9+4]!==f || [...encoded].filter(v=>v===f).length!==9))
      return "The sticker colors or counts are incorrect.";
    let c;
    try { c=Cube.fromString(encoded); } catch (_) {return "The cube state could not be read.";}
    if (!isPermutation(c.cp,8) || !isPermutation(c.ep,12) || c.asString()!==encoded)
      return "Some edge or corner pieces are invalid. Check the colors and face orientations.";
    if (sum(c.co)%3!==0 || sum(c.eo)%2!==0)
      return "One or more edges or corners have an impossible orientation. Check the sticker colors.";
    if (parity(c.cp)!==parity(c.ep)) return "The pieces are in an impossible arrangement. Review the colors and face orientations.";
    return "";
  }
  function encodeColors(model) {
    const counts=Object.fromEntries(COLOR_IDS.map(c=>[c,0]));
    for(const f of ORDER)for(const c of model[f]){
      if(!COLORS[c]) throw Error("Fill all 54 stickers first.");
      counts[c]++;
    }
    for(const c of COLOR_IDS)if(counts[c]!==9)throw Error("Each color must appear exactly nine times.");
    const centerMap=Object.fromEntries([...ORDER].map(f=>[f,model[f][4]]));
    if(new Set(Object.values(centerMap)).size!==6)throw Error("Each face must have a different center color.");
    const toFace=Object.fromEntries(Object.entries(centerMap).map(([f,c])=>[c,f]));
    const encoded=[...ORDER].map(f=>model[f].map(c=>toFace[c]).join("")).join("");
    const error=verifyEncoded(encoded);if(error)throw Error(error);
    return {encoded,centerMap};
  }
  function fromEncoded(state,map=DEFAULT_MAP) {
    return Object.fromEntries([...ORDER].map((f,i)=>[f,[...state.slice(i*9,i*9+9)].map(c=>map[c])]));
  }
  function solveState(encoded) {
    const error=verifyEncoded(encoded);if(error)throw Error(error);
    if(encoded===SOLVED)return [];
    // Search all states within four moves of both endpoints. If they
    // intersect, the best combined path is provably shortest (HTM <= 8).
    const short=exactShortSolution(encoded);if(short!==null)return short;
    if(!solveState.initialized){Cube.initSolver();solveState.initialized=true;}
    for(const limit of [22,27]){
      try{
        const solution=Cube.fromString(encoded).solve(limit).trim().split(/\s+/).filter(Boolean);
        if(solution.every(m=>/^[URFDLB](2|')?$/.test(m))&&
           Cube.fromString(encoded).move(solution.join(" ")).isSolved())return solution;
      }catch(_){}
    }
    throw Error("A valid solution could not be found. Try again.");
  }

  // Physical cubie coordinate system: +X right, +Y up, +Z front.
  function stickerPosition(f,i){
    const r=Math.floor(i/3),c=i%3;
    return {F:[c-1,1-r,1],B:[1-c,1-r,-1],R:[1,1-r,1-c],
      L:[-1,1-r,c-1],U:[c-1,1,r-1],D:[c-1,-1,1-r]}[f];
  }
  function rotate(v,axis,angle) {
    const [x,y,z]=v,c=Math.cos(angle),s=Math.sin(angle);
    if(axis===0)return [x,y*c-z*s,y*s+z*c];
    if(axis===1)return [x*c+z*s,y,-x*s+z*c];
    return [x*c-y*s,x*s+y*c,z];
  }
  function buildPieces(encoded,map=DEFAULT_MAP) {
    const pieces=[],lookup=new Map();
    for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
      if(x===0&&y===0&&z===0)continue;
      const piece={p:[x,y,z],stickers:[]};pieces.push(piece);lookup.set(keyOf(piece.p),piece);
    }
    for(const [fi,f] of [...ORDER].entries())for(let i=0;i<9;i++){
      const letter=encoded[fi*9+i];
      lookup.get(keyOf(stickerPosition(f,i))).stickers.push({n:normal[f].slice(),letter,color:map[letter]});
    }
    return pieces;
  }
  function turnInfo(move) {
    const [axis,side]=moveAxis[move[0]];
    const angle=(move.endsWith("2")?-Math.PI:move.endsWith("'")?Math.PI/2:-Math.PI/2)*side;
    return {axis,side,angle};
  }
  function applyTurn(pieces,move){
    const {axis,side,angle}=turnInfo(move);
    for(const p of pieces)if(p.p[axis]===side){
      p.p=rotate(p.p,axis,angle).map(Math.round);
      for(const st of p.stickers)st.n=rotate(st.n,axis,angle).map(Math.round);
    }
  }
  function piecesToString(pieces){
    const lookup=new Map(pieces.map(p=>[keyOf(p.p),p]));
    return [...ORDER].map(f=>Array.from({length:9},(_,i)=>lookup.get(keyOf(stickerPosition(f,i))).stickers.find(s=>same(s.n,normal[f])).letter).join("")).join("");
  }

  // Exact bounded bidirectional search with facelet permutations. The search
  // never runs on the UI thread when served from localhost.
  const ALL_MOVES=[...ORDER].flatMap(f=>[f,f+"2",f+"'"]);
  let solvedTree=null,movePermutations=null;
  function exactShortSolution(encoded){
    if(!movePermutations){
      const unique=Array.from({length:54},(_,i)=>String.fromCharCode(65+i)).join("");
      movePermutations=ALL_MOVES.map(move=>{
        const pieces=buildPieces(unique);applyTurn(pieces,move);
        return [...piecesToString(pieces)].map(ch=>ch.charCodeAt(0)-65);
      });
    }
    const moved=(state,i)=>{
      let out="";for(const source of movePermutations[i])out+=state[source];return out;
    };
    function tree(root,other=null){
      const seen=new Map([[root,[]]]),queue=[{state:root,path:[]}];
      let best=null;
      if(other?.has(root))best=other.get(root).slice().reverse().map(inverse);
      for(let head=0;head<queue.length;head++){
        const {state,path}=queue[head];
        if(path.length>=4||(best&&path.length>=best.length))continue;
        for(let i=0;i<ALL_MOVES.length;i++){
          const move=ALL_MOVES[i];
          if(path.length&&path[path.length-1][0]===move[0])continue;
          const next=moved(state,i);if(seen.has(next))continue;
          const route=path.concat(move);seen.set(next,route);
          if(route.length<4)queue.push({state:next,path:route});
          if(other?.has(next)){
            const candidate=route.concat(other.get(next).slice().reverse().map(inverse));
            if(!best||candidate.length<best.length)best=candidate;
          }
        }
      }
      return other?best:seen;
    }
    if(!solvedTree)solvedTree=tree(SOLVED);
    const best=tree(encoded,solvedTree);
    if(best&&!Cube.fromString(encoded).move(best.join(" ")).isSolved())throw Error("The short solution failed verification.");
    return best;
  }

  globalThis.CubiqCore = {ORDER,FACE_ORDER,SOLVED,DEMO,COLORS,DEFAULT_MAP,encodeColors,fromEncoded,verifyEncoded,solveState,buildPieces,applyTurn,piecesToString,inverse,exactShortSolution};
  if(typeof document==="undefined"){
    // The same script acts as the worker, so the project needs only 3 files.
    if(typeof self!=="undefined")self.onmessage=e=>{
      try {const moves=solveState(e.data.encoded);self.postMessage({id:e.data.id,moves});}
      catch(err){self.postMessage({id:e.data.id,error:err.message||"The solver could not finish."});}
    };
    return;
  }
  const $=id=>document.getElementById(id);
  const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
  function setText(id,text){$(id).textContent=text;}
  function show(id,visible){$(id).hidden=!visible;}

  // Perspective 3D renderer. Rubik turns rotate the entire selected cubie slice,
  // not just a flat sticker texture.
  class CubeView {
    constructor(canvas){
      this.canvas=canvas;this.ctx=canvas.getContext("2d");this.yaw=-.66;this.pitch=.46;
      this.zoom=1;this.pieces=[];this.anim=null;this.generation=0;this.drag=null;
      this.observer=new ResizeObserver(()=>this.draw());this.observer.observe(canvas.parentElement);
      canvas.addEventListener("pointerdown",e=>{
        if(e.button!==0&&e.pointerType==="mouse")return;
        this.drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener("pointermove",e=>{
        if(!this.drag||e.pointerId!==this.drag.id)return;
        this.yaw+=(e.clientX-this.drag.x)*.009;
        this.pitch=clamp(this.pitch+(e.clientY-this.drag.y)*.009,-1.52,1.52);
        this.drag.x=e.clientX;this.drag.y=e.clientY;this.draw();
      });
      const end=e=>{if(this.drag?.id===e.pointerId)this.drag=null;};
      canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);
      canvas.addEventListener("wheel",e=>{e.preventDefault();this.zoomBy(e.deltaY<0?1.09:1/1.09);},{passive:false});
    }
    cancelAnimation(){
      this.generation++;
      this.anim=null;
    }
    setState(encoded,map){this.cancelAnimation();this.pieces=buildPieces(encoded,map);this.draw();}
    resetView(){this.yaw=-.66;this.pitch=.46;this.zoom=1;this.draw();}
    zoomBy(factor){this.zoom=clamp(this.zoom*factor,.62,1.48);this.draw();}
    focus(f){
      [this.yaw,this.pitch]=FACE_VIEWS[f];this.draw();
    }
    view(v){return rotate(rotate(v,1,this.yaw),0,this.pitch);}
    draw(){
      const w=this.canvas.clientWidth,h=this.canvas.clientHeight;
      if(w<5||h<5||!this.pieces.length)return;
      const dpr=Math.min(window.devicePixelRatio||1,2);
      if(this.canvas.width!==Math.round(w*dpr)||this.canvas.height!==Math.round(h*dpr)){
        this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);
      }
      const ctx=this.ctx;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
      const scale=Math.min(w,h)*.176*this.zoom,D=9,cx=w/2,cy=h*.49;
      const project=v=>{const factor=D/(D-v[2]);return [cx+scale*v[0]*factor,cy-scale*v[1]*factor];};
      const transform=(v,active)=>this.view(active?rotate(v,this.anim.axis,this.anim.theta):v);
      const list=[];
      const polygon=(center,n,r)=>{
        const axis=n[0]?0:n[1]?1:2;
        const others=[0,1,2].filter(i=>i!==axis);
        return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
          const p=center.slice();p[others[0]]+=r*a;p[others[1]]+=r*b;return p;
        });
      };
      const N=Object.values(normal);
      for(const piece of this.pieces){
        const active=this.anim&&piece.p[this.anim.axis]===this.anim.side;
        for(const n of N){
          const c=piece.p.map((p,i)=>p+n[i]*.465);
          const center=transform(c,active),vn=transform(n,active);
          if(vn[0]*(-center[0])+vn[1]*(-center[1])+vn[2]*(D-center[2])<=0)continue;
          const corners=polygon(c,n,.465).map(p=>transform(p,active));
          const sticker=piece.stickers.find(st=>same(st.n,n));
          const sc=piece.p.map((p,i)=>p+n[i]*.472);
          const small=sticker?polygon(sc,n,.405).map(p=>transform(p,active)):null;
          const shade=.70+.30*clamp(vn[1]*.43+vn[2]*.75+.22,.05,1);
          list.push({depth:sum(corners.map(p=>p[2]))/4,corners,small,sticker,shade,active});
        }
      }
      list.sort((a,b)=>a.depth-b.depth);
      const path=pts=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();};
      // Subtle projected shadow under the cube.
      const shadowY=Math.min(h-6,cy+scale*1.77);
      ctx.save();ctx.translate(cx,shadowY);ctx.scale(1,.19);
      const gr=ctx.createRadialGradient(0,0,0,0,0,scale*1.85);gr.addColorStop(0,"rgba(0,0,0,.40)");gr.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=gr;ctx.fillRect(-scale*2,-scale*2,scale*4,scale*4);ctx.restore();
      for(const item of list){
        const pts=item.corners.map(project);
        path(pts);ctx.fillStyle="#21182f";ctx.fill();ctx.strokeStyle="#100a1b";ctx.lineWidth=1.15;ctx.lineJoin="round";ctx.stroke();
        if(item.small){
          const sp=item.small.map(project),hex=colorHex(item.sticker.color);
          path(sp);ctx.fillStyle=hex;ctx.fill();ctx.fillStyle="rgba(0,0,0,"+(1-item.shade)+")";ctx.fill();
          const ys=sp.map(([,y])=>y);
          const gloss=ctx.createLinearGradient(0,Math.min(...ys),0,Math.max(...ys));
          gloss.addColorStop(0,"#ffffff68");
          gloss.addColorStop(.28,"#ffffff12");
          gloss.addColorStop(.62,"#ffffff00");
          gloss.addColorStop(1,"#1b0e344d");
          ctx.fillStyle=gloss;ctx.fill();
          ctx.strokeStyle="#ffffff45";ctx.lineWidth=.9;ctx.stroke();
          if(item.active){ctx.strokeStyle="#ffffff70";ctx.lineWidth=1.4;ctx.stroke();}
        }
      }
      if(this.anim) this.drawTurnArrow(project);
    }
    drawTurnArrow(project){
      const {face,axis,angle,theta}=this.anim;
      const n=normal[face];
      if(this.view(n)[2]<.34)return;
      const start=stickerPosition(face,2).map((v,i)=>n[i]*1.49+(v-n[i])*.82);
      const points=Array.from({length:17},(_,i)=>project(this.view(rotate(start,axis,theta*.32+Math.sign(angle)*i*.09))));
      const ctx=this.ctx;
      const tip=points.at(-1),prev=points.at(-3);
      const heading=Math.atan2(tip[1]-prev[1],tip[0]-prev[0]);
      const size=clamp(Math.min(this.canvas.clientWidth,this.canvas.clientHeight)*.055,7,17);
      ctx.save();
      ctx.beginPath();
      points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      for(const wing of [-.56,.56]){
        ctx.moveTo(...tip);
        ctx.lineTo(tip[0]-size*Math.cos(heading+wing),tip[1]-size*Math.sin(heading+wing));
      }
      ctx.lineCap="round";
      ctx.lineJoin="round";
      ctx.strokeStyle="#121a14";
      ctx.lineWidth=clamp(size*.44,4,8);
      ctx.stroke();
      ctx.strokeStyle="#d8ffac";
      ctx.lineWidth=clamp(size*.22,2,4);
      ctx.stroke();
      ctx.restore();
    }
    transition(generation,duration,update){
      return new Promise(resolve=>{
        let start;
        const frame=now=>{
          if(generation!==this.generation){resolve(false);return;}
          start??=now;
          const progress=duration?clamp((now-start)/duration,0,1):1;
          update(progress*progress*(3-2*progress));
          if(progress<1)requestAnimationFrame(frame);
          else resolve(true);
        };
        requestAnimationFrame(frame);
      });
    }
    async animate(move,duration,direction,onPhase){
      const generation=this.generation,face=move[0],half=move.endsWith("2");
      // Undo a half turn by retracing its two clockwise quarter turns.
      const quarter=half?face+(direction<0?"'":""):move;
      const info=turnInfo(quarter);
      for(let phase=1;phase<=(half?2:1);phase++){
        onPhase(phase);
        this.anim={...info,face,theta:0};
        const complete=await this.transition(generation,duration,t=>{
          this.anim.theta=info.angle*t;
          this.draw();
        });
        if(!complete||generation!==this.generation)return false;
        if(half&&phase===1){
          // Keep the just-completed turn visible at its exact 90° endpoint.
          const paused=await this.transition(generation,240,()=>{});
          if(!paused||generation!==this.generation)return false;
        }
        applyTurn(this.pieces,quarter);
      }
      this.anim=null;this.draw();return true;
    }
  }

  const homeView=new CubeView($("homeCube")),solutionView=new CubeView($("solutionCube"));
  homeView.setState(DEMO,DEFAULT_MAP);
  let screen="home", model=blankCube(), editFace="F", selectedColor="r";
  let solveError="", solverBusy=false, solverToken=0;
  let solution=[],index=0,initialEncoded="",centerMap=DEFAULT_MAP,activeMove=null,autoplay=false,moveToken=0;
  let autoplayTimer=0, autoplayGapStart=0;
  let toastTimer=0, confirmAction=null;
  function toast(message){
    setText("toast",message);show("toast",true);clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>show("toast",false),3300);
  }
  function confirm(title,message,action){
    setText("confirmTitle",title);setText("confirmText",message);confirmAction=action;
    $("confirmDialog").showModal();
  }
  function navigate(target){
    if(screen==="solve"&&target!=="solve"){stopAutoplay();moveToken++;activeMove=null;solutionView.cancelAnimation();}
    if(screen==="edit"&&target!=="edit"){solverToken++;solverBusy=false;}
    screen=target;document.body.dataset.screen=screen;
    show("toast",false);clearTimeout(toastTimer);
    for(const name of ["home","edit","solve"])show(name+"Screen",name===screen);
    const step=screen==="home"?1:screen==="solve"?3:2;
    document.querySelectorAll(".step").forEach(node=>{
      const n=Number(node.dataset.step);node.classList.toggle("active",n===step);node.classList.toggle("done",n<step);
      node.setAttribute("aria-current",n===step?"step":"false");
    });
    if(target==="edit"){setEditView("stickers");renderEditor();}
    if(target==="home")requestAnimationFrame(()=>homeView.draw());
    if(target==="solve")requestAnimationFrame(()=>solutionView.draw());

  }
  function resetModel(){
    solverToken++;solverBusy=false;
    model=blankCube();editFace="F";selectedColor="r";solveError="";
  }
  function goHome(){navigate("home");}
  $("brand").onclick=goHome;
  document.querySelectorAll("[data-home]").forEach(b=>b.onclick=goHome);
  $("helpBtn").onclick=()=>$("helpDialog").showModal();
  $("closeHelp").onclick=$("helpDone").onclick=()=>$("helpDialog").close();
  $("confirmCancel").onclick=()=>$("confirmDialog").close();
  $("confirmOk").onclick=()=>{const a=confirmAction;confirmAction=null;$("confirmDialog").close();if(a)a();};
  $("homeResetView").onclick=()=>homeView.resetView();
  $("manualStart").onclick=()=>navigate("edit");
  $("demoBtn").onclick=()=>{
    model=fromEncoded(DEMO);solveError="";editFace="F";navigate("edit");
    toast("Sample cube loaded. Select Find solution to begin.");
  };

  const netPos={U:[2,1],L:[1,2],F:[2,2],R:[3,2],B:[4,2],D:[2,3]};
  function editChange(){if(solverBusy){solverToken++;solverBusy=false;}solveError="";renderEditor();}
  function setEditView(view){
    $("stickersPanel").parentElement.dataset.view=view;
    $("showStickers").setAttribute("aria-pressed",String(view==="stickers"));
    $("showOverview").setAttribute("aria-pressed",String(view==="overview"));
  }
  $("showStickers").onclick=()=>setEditView("stickers");
  $("showOverview").onclick=()=>setEditView("overview");
  function pickFace(f){editFace=f;setEditView("stickers");renderEditor();}
  function paint(i){
    model[editFace][i]=selectedColor;editChange();
  }
  function renderEditor(){
    const done=[...ORDER].flatMap(f=>model[f]).filter(Boolean).length;
    const [t,r,b,l]=NEIGHBORS[editFace];
    for(const [id,f] of [["editTop",t],["editRight",r],["editBottom",b],["editLeft",l]])setText(id,NAMES[f]);
    $("faceTabs").replaceChildren(...[...FACE_ORDER].map(f=>{
      const btn=el("button","face-tab"+(f===editFace?" current":""),f);
      const complete=model[f].every(Boolean);btn.append(el("span","",complete?"✓ "+FACE_LABELS[f]:FACE_LABELS[f]));
      btn.title=NAMES[f];btn.setAttribute("aria-label",FACE_LABELS[f]);btn.setAttribute("aria-pressed",String(f===editFace));btn.onclick=()=>pickFace(f);return btn;
    }));
    $("paintGrid").replaceChildren(...model[editFace].map((c,i)=>{
      const btn=el("button","paint-cell"+(!c?" blank":"")+(i===4?" center":""),c?c.toUpperCase():"·");
      btn.style.background=c?colorHex(c):"";btn.style.color=c?COLORS[c].ink:"";
      btn.setAttribute("aria-label",NAMES[editFace]+" sticker "+(i+1)+", "+(c?COLORS[c].name:"empty")+(i===4?", center":""));
      btn.onclick=()=>{paint(i);$("paintGrid").children[i].focus({preventScroll:true});};return btn;
    }));
    $("palette").replaceChildren(...COLOR_IDS.map(c=>{
      const btn=el("button","swatch"+(selectedColor===c?" selected":""));
      const swatch=el("i");swatch.style.background=COLORS[c].hex;btn.append(swatch,el("span","",COLORS[c].name));btn.setAttribute("aria-label",COLORS[c].name);btn.setAttribute("aria-pressed",String(selectedColor===c));btn.onclick=()=>{selectedColor=c;renderEditor();$("palette").children[COLOR_IDS.indexOf(c)].focus({preventScroll:true});};return btn;
    }));
    $("eraseMode").classList.toggle("active",selectedColor===null);
    $("eraseMode").setAttribute("aria-pressed",String(selectedColor===null));
    $("fillFace").disabled=selectedColor===null;
    $("prevFace").disabled=FACE_ORDER.indexOf(editFace)===0;
    $("nextFace").disabled=FACE_ORDER.indexOf(editFace)===5;
    setText("stickerCount",done+" / 54");$("fillBar").style.width=done/54*100+"%";
    $("cubeNet").replaceChildren(...[...ORDER].map(f=>{
      const btn=el("button","net-face"+(f===editFace?" active":""));
      const [col,row]=netPos[f];btn.style.gridColumn=col;btn.style.gridRow=row;btn.title=NAMES[f];btn.setAttribute("aria-label",NAMES[f]);
      btn.append(el("b","",NAMES[f]));
      const tiles=el("div","net-tiles");model[f].forEach(c=>{const tile=el("i");tile.style.background=colorHex(c);tiles.append(tile);});
      btn.append(tiles);btn.onclick=()=>pickFace(f);return btn;
    }));
    const all=[...ORDER].flatMap(f=>model[f]),counts=Object.fromEntries(COLOR_IDS.map(c=>[c,all.filter(v=>v===c).length]));
    $("colorCounts").replaceChildren(...COLOR_IDS.map(c=>{
      const item=el("div","count-item"+(counts[c]>9?" over":""));const sw=el("i");sw.style.background=colorHex(c);item.append(sw,el("span","",COLORS[c].name),el("b","",counts[c]+"/9"));return item;
    }));
    let message="",type="";
    if(solveError){message=solveError;type="error";}
    else if(done<54){message=(54-done)+" stickers left to fill.";}
    else{
      try{encodeColors(model);message="Ready to solve.";type="success";}
      catch(e){message=e.message;type="error";}
    }
    $("editStatus").className="notice "+type;setText("editStatus",message);
    $("solveBtn").disabled=solverBusy||done!==54;
    setText("solveLabel",solverBusy?"Finding solution…":"Find solution");
  }
  $("prevFace").onclick=()=>pickFace(FACE_ORDER[Math.max(0,FACE_ORDER.indexOf(editFace)-1)]);
  $("nextFace").onclick=()=>pickFace(FACE_ORDER[Math.min(5,FACE_ORDER.indexOf(editFace)+1)]);
  $("fillFace").onclick=()=>{
    if(selectedColor===null)return;
    const fill=()=>{model[editFace]=Array(9).fill(selectedColor);editChange();};
    if(model[editFace].some(c=>c&&c!==selectedColor))confirm("Fill this face?","All nine stickers on this face will use the selected color.",fill);else fill();
  };
  $("eraseMode").onclick=()=>{selectedColor=selectedColor===null?"r":null;renderEditor();};
  $("rotateFace").onclick=()=>{
    const old=model[editFace],mapping=[6,3,0,7,4,1,8,5,2];
    model[editFace]=mapping.map(i=>old[i]);editChange();
  };
  $("clearBtn").onclick=()=>confirm("Clear all colors?","This clears the stickers on all six faces.",()=>{resetModel();renderEditor();});
  // A separate worker keeps the interface responsive during solver table setup.
  let worker=null,jobCounter=0,promises=new Map();
  function requestSolution(encoded){
    if(encoded===SOLVED)return Promise.resolve([]);
    if(!worker){
      try{
        worker=new Worker("script.js");
        worker.onmessage=e=>{
          const p=promises.get(e.data.id);if(!p)return;promises.delete(e.data.id);
          if(e.data.error)p.reject(Error(e.data.error));else p.resolve(e.data.moves);
        };
        worker.onerror=()=>{
          const pending=[...promises.values()];
          promises.clear();worker?.terminate();worker=null;
          pending.forEach(p=>p.reject(Error("Worker failed")));
        };
      }catch(_){worker=null;}
    }
    if(!worker)return new Promise((resolve,reject)=>setTimeout(()=>{try{resolve(solveState(encoded));}catch(e){reject(e);}},50));
    const id=++jobCounter;
    return new Promise((resolve,reject)=>{
      promises.set(id,{resolve,reject});
      try{worker.postMessage({id,encoded});}catch(e){promises.delete(id);reject(e);}
    }).catch(error=>{
      if(error.message!=="Worker failed")throw error;
      return new Promise((resolve,reject)=>setTimeout(()=>{try{resolve(solveState(encoded));}catch(e){reject(e);}},50));
    });
  }
  async function beginSolve(){
    if(solverBusy)return;
    let state;
    try{state=encodeColors(model);}catch(error){solveError=error.message;renderEditor();return;}
    solverBusy=true;solveError="";renderEditor();const token=++solverToken;
    try{
      const moves=await requestSolution(state.encoded);
      if(token!==solverToken||screen!=="edit")return;
      initialEncoded=state.encoded;centerMap=state.centerMap;solution=moves;index=0;stopAutoplay();activeMove=null;moveToken++;
      solutionView.setState(initialEncoded,centerMap);solutionView.resetView();
      solverBusy=false;navigate("solve");renderMoves();
    }catch(err){
      if(token!==solverToken)return;
      solveError=err.message||"Could not solve the cube. Try again.";solverBusy=false;renderEditor();
    }
  }
  $("solveBtn").onclick=beginSolve;
  function turnDirection(move,direction){
    return (move.endsWith("2")?direction<0:move.endsWith("'"))?"counterclockwise":"clockwise";
  }
  let sequencePage=0;
  const sequencePanel=$("sequencePanel"),inlineMoves=$("inlineMoves");
  function moveChip(move,i,select){
    const btn=el("button","move-chip"+(i<index?" past":i===index?" current":""),move);
    btn.title="Show the cube after move "+(i+1);
    btn.setAttribute("aria-label","Move "+(i+1)+", "+move);
    if(i===index)btn.setAttribute("aria-current","step");
    btn.onclick=()=>select(i+1);
    return btn;
  }
  function renderInlineSequence(followCurrent=false){
    if(screen!=="solve"||!solution.length)return;
    const available=inlineMoves.getBoundingClientRect().width;
    if(!available)return;
    const style=getComputedStyle(sequencePanel);
    const width=parseFloat(style.getPropertyValue("--move-width"));
    const gap=parseFloat(style.getPropertyValue("--move-gap"));
    const rows=Number(style.getPropertyValue("--sequence-rows"));
    const columns=Math.max(1,Math.floor((available+gap)/(width+gap)));
    const capacity=columns*rows;
    inlineMoves.style.setProperty("--visible-rows",Math.min(rows,Math.ceil(solution.length/columns)));
    const lastPage=Math.ceil(solution.length/capacity)-1;
    if(followCurrent)sequencePage=Math.floor(Math.min(index,solution.length-1)/capacity);
    sequencePage=clamp(sequencePage,0,lastPage);
    const start=sequencePage*capacity;
    inlineMoves.replaceChildren(...solution.slice(start,start+capacity).map((move,offset)=>{
      const chip=moveChip(move,start+offset,jumpTo);
      chip.disabled=Boolean(activeMove);
      return chip;
    }));
    $("prevSequence").disabled=sequencePage===0;
    $("nextSequence").disabled=sequencePage===lastPage;
    sequencePanel.classList.toggle("single-page",lastPage===0);
  }
  $("prevSequence").onclick=()=>{sequencePage--;renderInlineSequence();};
  $("nextSequence").onclick=()=>{sequencePage++;renderInlineSequence();};
  let sequenceWidth=0;
  const sequenceObserver=new ResizeObserver(([entry])=>{
    const {width}=entry.contentRect;
    if(width===sequenceWidth)return;
    sequenceWidth=width;renderInlineSequence(true);
  });
  sequenceObserver.observe(inlineMoves);
  window.addEventListener("resize",()=>renderInlineSequence(true));
  function renderMoves(){
    const total=solution.length,finished=index===total,turning=Boolean(activeMove);
    const m=activeMove?.move??solution[index];
    const half=m?.endsWith("2");
    setText("moveProgress",index+" / "+total);
    $("moveBar").style.width=(total?100*index/total:100)+"%";
    setText("moveHeader",turning?(activeMove.direction<0?"Undo move "+index:"Playing move "+(index+1)):finished?"Complete!":"Next move "+(index+1));
    setText("moveSymbol",m??"✓");
    const desc=$("moveDescription");desc.replaceChildren();
    if(m){
      const direction=turnDirection(m,activeMove?.direction??1);
      const sw=el("i","mini-swatch");sw.style.background=colorHex(centerMap[m[0]]);
      desc.append(sw,document.createTextNode(FACE_LABELS[m[0]]+" · "+(half?"180°":"90°")+" "+direction));
      setText("moveHint",half?"Two 90° turns with a short pause.":"Look straight at the turning face.");
    }else{
      desc.append(document.createTextNode("Cube solved!"));
      setText("moveHint",total?"Use Previous to review the moves.":"This cube was already solved.");
    }
    $("prevMove").disabled=turning||index===0;
    $("nextMove").disabled=turning||finished;
    $("playMoves").disabled=!autoplay&&(turning||finished);
    setText("playMoves",autoplay?"Ⅱ Pause":"▶ Play");
    $("restartMoves").disabled=turning||index===0;
    $("focusFace").disabled=turning||finished;
    $("resetView").disabled=turning;
    $("openMoves").disabled=turning||!total;
    show("sequencePanel",total>0);
    renderInlineSequence(true);
  }
  function renderSequence(){
    $("moveList").replaceChildren(...solution.map((move,i)=>moveChip(move,i,n=>{
      $("movesDialog").close();
      jumpTo(n);
    })));
  }
  const PLAYBACK_DELAYS=[2400,1700,1200,800,500,200,0];
  const playbackSpeed=$("playbackSpeed");
  function playbackDelay(){
    return PLAYBACK_DELAYS[Number(playbackSpeed.value)];
  }
  function scheduleAutoplay(){
    clearTimeout(autoplayTimer);
    const remaining=Math.max(0,playbackDelay()-(performance.now()-autoplayGapStart));
    autoplayTimer=setTimeout(()=>{
      autoplayTimer=0;step(1);
    },remaining);
  }
  function stopAutoplay(){
    autoplay=false;clearTimeout(autoplayTimer);autoplayTimer=0;
  }
  async function step(direction){
    if(screen!=="solve"||activeMove||(direction===1?index>=solution.length:index===0))return;
    const move=direction===1?solution[index]:inverse(solution[index-1]);
    activeMove={move,direction};
    const token=moveToken;
    renderMoves();
    const complete=await solutionView.animate(move,reducedMotion()?0:470,direction,phase=>{
      if(move.endsWith("2"))setText("moveHint","Quarter turn "+phase+" of 2");
    });
    if(token!==moveToken||screen!=="solve"||!complete)return;
    index+=direction;activeMove=null;
    if(index===solution.length)stopAutoplay();
    renderMoves();
    if(autoplay){
      autoplayGapStart=performance.now();scheduleAutoplay();
    }
  }
  function jumpTo(n){
    if(activeMove)return;
    stopAutoplay();moveToken++;solutionView.setState(initialEncoded,centerMap);
    for(let i=0;i<n;i++)applyTurn(solutionView.pieces,solution[i]);
    index=n;solutionView.draw();renderMoves();
  }
  function manualStep(direction){
    const wasPlaying=autoplay;
    stopAutoplay();
    if(wasPlaying)renderMoves();
    step(direction);
  }
  $("nextMove").onclick=()=>manualStep(1);
  $("prevMove").onclick=()=>manualStep(-1);
  $("restartMoves").onclick=()=>jumpTo(0);
  $("playMoves").onclick=()=>{
    if(autoplay){stopAutoplay();renderMoves();return;}
    autoplay=true;step(1);
  };
  $("openMoves").onclick=()=>{
    stopAutoplay();renderMoves();renderSequence();
    setText("copyMoves","Copy moves");
    $("movesDialog").showModal();
  };
  $("closeMoves").onclick=()=>$("movesDialog").close();
  $("focusFace").onclick=()=>{if(solution[index])solutionView.focus(solution[index][0]);};
  $("resetView").onclick=()=>solutionView.resetView();
  $("zoomIn").onclick=()=>solutionView.zoomBy(1.12);$("zoomOut").onclick=()=>solutionView.zoomBy(1/1.12);
  playbackSpeed.oninput=()=>{
    const seconds=playbackDelay()/1000;
    setText("playbackLabel",seconds?seconds+" s pause":"No pause");
    playbackSpeed.setAttribute("aria-valuetext",seconds?seconds+" seconds between moves":"No pause between moves");
    if(autoplayTimer)scheduleAutoplay();
  };
  $("copyMoves").onclick=async()=>{
    const text=solution.join(" ");
    let copied=false;
    try{
      await navigator.clipboard.writeText(text);
      copied=true;
    }catch(_){
      const box=document.createElement("textarea");
      box.value=text;box.style.position="fixed";$("movesDialog").append(box);box.select();
      try{copied=document.execCommand("copy");}catch(_){}
      box.remove();$("copyMoves").focus();
    }
    setText("copyMoves",copied?"Moves copied":"Could not copy moves");
  };
  $("backEdit").onclick=()=>navigate("edit");
  $("newCube").onclick=()=>confirm("Start a new cube?","This clears the current colors and solution.",()=>{resetModel();navigate("home");});
  document.addEventListener("keydown",e=>{
    if(document.querySelector("dialog[open]")||["INPUT","TEXTAREA","SELECT"].includes(e.target.tagName))return;
    if(screen==="edit"&&e.key.length===1&&COLOR_IDS.includes(e.key.toLowerCase())){selectedColor=e.key.toLowerCase();renderEditor();}
    if(screen==="solve"&&!e.repeat){
      if(e.key==="ArrowRight"){e.preventDefault();manualStep(1);}
      else if(e.key==="ArrowLeft"){e.preventDefault();manualStep(-1);}
    }
  });
  document.body.dataset.screen="home";renderEditor();
})();
