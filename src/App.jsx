import { useEffect, useState } from "react";
import "./App.css";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

const API_URL =
  "https://api.themoviedb.org/3/discover/movie?with_origin_country=IN&sort_by=popularity.desc";

const genreIds = {
  Action: 28,
  Comedy: 35,
  Horror: 27,
  Romance: 10749,
};

const IMAGE_BASE = "https://image.tmdb.org/t/p/";
const WATCHLIST_KEY = "cinescopeWatchlist";

function App() {
  const [movies, setMovies] = useState([]);
  const [popularMovies, setPopularMovies] = useState([]);
  const [topRatedMovies, setTopRatedMovies] = useState([]);
  const [upcomingMovies, setUpcomingMovies] = useState([]);
  const [popularTVShows, setPopularTVShows] = useState([]);

  const [searchResults, setSearchResults] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);

  const [selectedGenre, setSelectedGenre] = useState("");
  const [genreMovies, setGenreMovies] = useState([]);

  const [watchlist, setWatchlist] = useState(() => {
    try {
      const savedWatchlist = localStorage.getItem(WATCHLIST_KEY);
      return savedWatchlist ? JSON.parse(savedWatchlist) : [];
    } catch {
      return [];
    }
  });
  const [showWatchlist, setShowWatchlist] = useState(false);

  const [selectedMovie, setSelectedMovie] = useState(null);
  const [movieDetails, setMovieDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const isSearching = searchQuery.trim() !== "";
  const genreId = genreIds[selectedGenre];
  const featuredMovie = movies[activeHeroIndex] || movies[0];
  useEffect(() => {
    const heroMovieCount = Math.min(movies.length, 5);

    if (heroMovieCount <= 1) return;

    const timer = setInterval(() => {
      setActiveHeroIndex((currentIndex) => {
        return (currentIndex + 1) % heroMovieCount;
      });
    }, 10000);

    return () => clearInterval(timer);
  }, [movies.length]);

  useEffect(() => {
    fetch(
      `https://api.themoviedb.org/3/trending/movie/week?api_key=${API_KEY}`
    )
      .then((response) => response.json())
      .then((data) => setMovies(data.results || []))
      .catch(() => setMovies([]));
  }, []);

  useEffect(() => {
    fetch(`${API_URL}&api_key=${API_KEY}`)
      .then((response) => response.json())
      .then((data) => setPopularMovies(data.results || []))
      .catch(() => setPopularMovies([]));
  }, []);

  useEffect(() => {
    fetch(
      `https://api.themoviedb.org/3/discover/movie?with_origin_country=IN&sort_by=vote_average.desc&vote_count.gte=100&api_key=${API_KEY}`
    )
      .then((response) => response.json())
      .then((data) => setTopRatedMovies(data.results || []))
      .catch(() => setTopRatedMovies([]));
  }, []);

  useEffect(() => {
    fetch(
      `https://api.themoviedb.org/3/discover/movie?with_origin_country=IN&sort_by=release_date.asc&release_date.gte=2026-11-26&api_key=${API_KEY}`
    )
      .then((response) => response.json())
      .then((data) => setUpcomingMovies(data.results || []))
      .catch(() => setUpcomingMovies([]));
  }, []);

  useEffect(() => {
    fetch(
      `https://api.themoviedb.org/3/discover/tv?with_origin_country=IN&sort_by=popularity.desc&api_key=${API_KEY}`
    )
      .then((response) => response.json())
      .then((data) => setPopularTVShows(data.results || []))
      .catch(() => setPopularTVShows([]));
  }, []);

  // Search Movies
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchError("");
      return;
    }

    const controller = new AbortController();
    setSearchLoading(true);
    setSearchError("");

    fetch(
      `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(
        searchQuery.trim()
      )}&api_key=${API_KEY}`,
      { signal: controller.signal }
    )
      .then((response) => {
        if (!response.ok) throw new Error("Failed to fetch movies");
        return response.json();
      })
      .then((data) => setSearchResults(data.results || []))
      .catch((error) => {
        if (error.name !== "AbortError") {
          setSearchError("Something went wrong. Please try again.");
          setSearchResults([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setSearchLoading(false);
      });

    return () => controller.abort();
  }, [searchQuery]);

  // Genre Movies
  useEffect(() => {
    if (!selectedGenre) {
      setGenreMovies([]);
      return;
    }

    const controller = new AbortController();

    fetch(
      `https://api.themoviedb.org/3/discover/movie?with_origin_country=IN&with_genres=${genreId}&api_key=${API_KEY}`,
      { signal: controller.signal }
    )
      .then((response) => {
        if (!response.ok) throw new Error("Failed to fetch genre movies");
        return response.json();
      })
      .then((data) => setGenreMovies(data.results || []))
      .catch((error) => {
        if (error.name !== "AbortError") setGenreMovies([]);
      });

    return () => controller.abort();
  }, [selectedGenre, genreId]);

  // Save watchlist to LocalStorage
  useEffect(() => {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
  }, [watchlist]);

  const isInWatchlist = (movieId) =>
    watchlist.some((item) => item.id === movieId);

  const toggleWatchlist = (movie) => {
    setWatchlist((currentList) => {
      const alreadySaved = currentList.some((item) => item.id === movie.id);

      if (alreadySaved) {
        return currentList.filter((item) => item.id !== movie.id);
      }

      return [
        ...currentList,
        {
          id: movie.id,
          title: movie.title || movie.name,
          poster_path: movie.poster_path,
          backdrop_path: movie.backdrop_path,
          vote_average: movie.vote_average,
          release_date: movie.release_date,
          overview: movie.overview,
        },
      ];
    });
  };

  const openMovieDetails = (movie, mediaType = "movie") => {
    setSelectedMovie({ ...movie, mediaType });
    setMovieDetails(null);
    setDetailsError("");
    setDetailsLoading(true);

    fetch(
      `https://api.themoviedb.org/3/${mediaType}/${movie.id}?api_key=${API_KEY}&append_to_response=credits`
    )
      .then((response) => {
        if (!response.ok) throw new Error("Could not load movie details");
        return response.json();
      })
      .then((data) => setMovieDetails(data))
      .catch(() => setDetailsError("Unable to load details. Please try again."))
      .finally(() => setDetailsLoading(false));
  };

  const closeMovieDetails = () => {
    setSelectedMovie(null);
    setMovieDetails(null);
    setDetailsError("");
  };

  const goHome = () => {
    setShowWatchlist(false);
    setSearchQuery("");
    setSelectedGenre("");
  };

  const renderMovieCard = (movie, mediaType = "movie", key = movie.id) => (
    <div
      className="movie-card clickable-movie-card"
      key={key}
      role="button"
      tabIndex={0}
      aria-label={`View details for ${movie.title || movie.name}`}
      onClick={() => openMovieDetails(movie, mediaType)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openMovieDetails(movie, mediaType);
        }
      }}
    >
      {movie.poster_path ? (
        <img
          src={`${IMAGE_BASE}w500${movie.poster_path}`}
          alt={movie.title || movie.name}
        />
      ) : (
        <div className="poster-placeholder">No poster available</div>
      )}

      <span className="movie-rating">
        ⭐ {Number(movie.vote_average || 0).toFixed(1)}
      </span>

      <button
        className={`card-watchlist-button ${isInWatchlist(movie.id) ? "saved" : ""
          }`}
        aria-label={
          isInWatchlist(movie.id) ? "Remove from watchlist" : "Add to watchlist"
        }
        title={isInWatchlist(movie.id) ? "Remove from watchlist" : "Add to watchlist"}
        onClick={(event) => {
          event.stopPropagation();
          toggleWatchlist(movie);
        }}
      >
        {isInWatchlist(movie.id) ? "♥" : "＋"}
      </button>

      <h3>{movie.title || movie.name}</h3>
    </div>
  );

  return (
    <div>
      <nav>
        <h2 onClick={goHome} className="brand-link">CineScope</h2>

        <div>
          <a href="#home" onClick={goHome}>Home</a>
          <a
            href="#movies"
            onClick={() => {
              setShowWatchlist(false);
              setSearchQuery("");
              setSelectedGenre("");
            }}
          >
            Movies
          </a>
          <a href="#tv" onClick={() => setShowWatchlist(false)}>TV Shows</a>
          <a
            href="#watchlist"
            onClick={(event) => {
              event.preventDefault();
              setShowWatchlist(true);
              setSearchQuery("");
              setSelectedGenre("");
            }}
          >
            Watchlist ({watchlist.length})
          </a>
        </div>

        <input
          type="text"
          placeholder="Search movies..."
          className="search-input"
          value={searchQuery}
          onChange={(event) => {
            setSearchQuery(event.target.value);
            setShowWatchlist(false);
          }}
        />
      </nav>
      {/* Featured Hero Section */}
      {!isSearching && !selectedGenre && !showWatchlist && (
        <section className="featured-hero" id="home">
          {featuredMovie?.backdrop_path && (
            <img
              key={featuredMovie.id}
              className="featured-hero-backdrop"
              src={`${IMAGE_BASE}w1280${featuredMovie.backdrop_path}`}
              alt=""
            />
          )}
          <div className="featured-hero-overlay" />
          <div className="featured-hero-content">
            <span className="featured-label">THIS WEEK'S TRENDING</span>
            <h1>{featuredMovie?.title || "Discover Your Next Favorite Movie"}</h1>
            <p>
              {featuredMovie?.overview ||
                "Explore trending movies, top rated films and popular TV shows."}
            </p>
            {featuredMovie && (
              <div className="featured-meta">
                <span>⭐ {Number(featuredMovie.vote_average || 0).toFixed(1)}</span>
                {featuredMovie.release_date && (
                  <span>{featuredMovie.release_date.slice(0, 4)}</span>
                )}
              </div>
            )}
            <div className="featured-actions">
              {featuredMovie && (
                <button
                  className="hero-details-button"
                  onClick={() => openMovieDetails(featuredMovie)}
                >
                  ▶ View Details
                </button>
              )}
              {featuredMovie && (
                <button
                  className="hero-watchlist-button"
                  onClick={() => toggleWatchlist(featuredMovie)}
                >
                  {isInWatchlist(featuredMovie.id)
                    ? "♥ Added to Watchlist"
                    : "＋ Add to Watchlist"}
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Search Results */}
      {isSearching && (
        <section className="content-section">
          <h2>Search Results for "{searchQuery}"</h2>

          {searchLoading && <p className="search-message">Searching movies...</p>}
          {searchError && <p className="search-message">{searchError}</p>}

          {!searchLoading && !searchError && searchResults.length === 0 && (
            <p className="search-message">No movies found.</p>
          )}

          {!searchLoading && searchResults.length > 0 && (
            <div className="search-results-grid">
              {searchResults.map((movie) => (
                <div className="search-result-wrapper" key={movie.id}>
                  {renderMovieCard(movie)}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Genre Filter */}
      {!isSearching && !showWatchlist && (
        <div className="genre-filter">
          <button
            className={selectedGenre === "" ? "active" : ""}
            onClick={() => setSelectedGenre("")}
          >
            All
          </button>
          <button
            className={selectedGenre === "Action" ? "active" : ""}
            onClick={() => setSelectedGenre("Action")}
          >
            Action
          </button>
          <button
            className={selectedGenre === "Comedy" ? "active" : ""}
            onClick={() => setSelectedGenre("Comedy")}
          >
            Comedy
          </button>
          <button
            className={selectedGenre === "Horror" ? "active" : ""}
            onClick={() => setSelectedGenre("Horror")}
          >
            Horror
          </button>
          <button
            className={selectedGenre === "Romance" ? "active" : ""}
            onClick={() => setSelectedGenre("Romance")}
          >
            Romance
          </button>
        </div>
      )}

      {/* Watchlist */}
      {showWatchlist && (
        <section className="content-section watchlist-section" id="watchlist">
          <h2>My Watchlist</h2>
          {watchlist.length === 0 ? (
            <p className="search-message">
              Your watchlist is empty. Add movies using the ＋ button on a movie card.
            </p>
          ) : (
            <div className="search-results-grid">
              {watchlist.map((movie) => (
                <div className="search-result-wrapper" key={movie.id}>
                  {renderMovieCard(movie)}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Genre Movies */}
      {!isSearching && !showWatchlist && selectedGenre && (
        <section className="content-section">
          <h2>{selectedGenre} Movies</h2>
          {genreMovies.length === 0 ? (
            <p className="search-message">Loading movies or no movies found...</p>
          ) : (
            <div className="search-results-grid">
              {genreMovies.map((movie) => (
                <div className="search-result-wrapper" key={movie.id}>
                  {renderMovieCard(movie)}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      {/* Trending Movies */}
      {!isSearching && !selectedGenre && !showWatchlist && (
        <section className="content-section" id="movies">
          <h2>Trending Movies</h2>
          <div className="movie-row-wrapper">
            <div className="movie-row">
              {[...movies, ...movies].map((movie, index) =>
                renderMovieCard(movie, "movie", `${movie.id}-${index}`)
              )}
            </div>
          </div>
        </section>
      )}

      {/* Popular Movies */}
      {!isSearching && !selectedGenre && !showWatchlist && (
        <section className="content-section">
          <h2>Popular Movies</h2>
          <div className="movie-row-wrapper">
            <div className="movie-row">
              {[...popularMovies, ...popularMovies].map((movie, index) =>
                renderMovieCard(movie, "movie", `${movie.id}-${index}`)
              )}
            </div>
          </div>
        </section>
      )}

      {/* Top Rated Movies */}
      {!isSearching && !selectedGenre && !showWatchlist && (
        <section className="content-section">
          <h2>Top Rated Movies</h2>
          <div className="movie-row-wrapper">
            <div className="movie-row">
              {[...topRatedMovies, ...topRatedMovies].map((movie, index) =>
                renderMovieCard(movie, "movie", `${movie.id}-${index}`)
              )}
            </div>
          </div>
        </section>
      )}

      {/* Upcoming Movies */}
      {!isSearching && !selectedGenre && !showWatchlist && (
        <section className="content-section">
          <h2>Upcoming Movies</h2>
          <div className="movie-row-wrapper">
            <div className="movie-row">
              {[...upcomingMovies, ...upcomingMovies].map((movie, index) =>
                renderMovieCard(movie, "movie", `${movie.id}-${index}`)
              )}
            </div>
          </div>
        </section>
      )}

      {/* Popular TV Shows */}
      {!isSearching && !selectedGenre && !showWatchlist && (
        <section className="content-section" id="tv">
          <h2>Popular TV Shows</h2>
          <div className="movie-row-wrapper">
            <div className="movie-row">
              {[...popularTVShows, ...popularTVShows].map((show, index) =>
                renderMovieCard(show, "tv", `${show.id}-${index}`)
              )}
            </div>
          </div>
        </section>
      )}

      {/* Movie Details Modal */}
      {selectedMovie && (
        <div className="details-modal-backdrop" onClick={closeMovieDetails}>
          <div
            className="details-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedMovie.title || selectedMovie.name} details`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="details-close-button"
              onClick={closeMovieDetails}
              aria-label="Close details"
            >
              ×
            </button>

            {(movieDetails?.backdrop_path || selectedMovie.backdrop_path) && (
              <div className="details-backdrop">
                <img
                  src={`${IMAGE_BASE}w1280${movieDetails?.backdrop_path || selectedMovie.backdrop_path
                    }`}
                  alt=""
                />
                <div className="details-backdrop-shade" />
              </div>
            )}

            <div className="details-content">
              {detailsLoading && <p className="search-message">Loading details...</p>}
              {detailsError && <p className="search-message">{detailsError}</p>}

              {!detailsLoading && movieDetails && (
                <>
                  <h2>{movieDetails.title || movieDetails.name}</h2>
                  {movieDetails.tagline && (
                    <p className="details-tagline">{movieDetails.tagline}</p>
                  )}

                  <div className="details-meta">
                    {movieDetails.release_date && (
                      <span>Release: {movieDetails.release_date}</span>
                    )}
                    {movieDetails.first_air_date && (
                      <span>First aired: {movieDetails.first_air_date}</span>
                    )}
                    <span>
                      ⭐ {Number(movieDetails.vote_average || 0).toFixed(1)}
                    </span>
                    {movieDetails.runtime && <span>{movieDetails.runtime} min</span>}
                  </div>

                  <div className="details-genres">
                    {(movieDetails.genres || []).map((genre) => (
                      <span key={genre.id}>{genre.name}</span>
                    ))}
                  </div>

                  <h3>Overview</h3>
                  <p className="details-overview">
                    {movieDetails.overview || "No overview available."}
                  </p>

                  {movieDetails.credits?.cast?.length > 0 && (
                    <p className="details-cast">
                      <strong>Cast:</strong>{" "}
                      {movieDetails.credits.cast
                        .slice(0, 5)
                        .map((person) => person.name)
                        .join(", ")}
                    </p>
                  )}

                  {selectedMovie.mediaType !== "tv" && (
                    <button
                      className="hero-watchlist-button details-watchlist-button"
                      onClick={() => toggleWatchlist(movieDetails)}
                    >
                      {isInWatchlist(movieDetails.id)
                        ? "♥ Remove from Watchlist"
                        : "＋ Add to Watchlist"}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;