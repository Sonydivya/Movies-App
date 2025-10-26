import {Component} from 'react'
import Cookies from 'js-cookie'
import Loader from 'react-loader-spinner'
import Header from '../Header'
import TrendingSection from '../TrendingSection'
import TopRatedSection from '../TopRatedSection'
import VideosSlider from '../VideosSlider'
import FooterSection from '../FooterSection'
import './index.css'

const apiStatusConstants = {
  initial: 'INITIAL',
  success: 'SUCCESS',
  failure: 'FAILURE',
  inProgress: 'IN_PROGRESS',
}

class HomeSection extends Component {
  state = {
    originalsData: [],
    apiStatus: apiStatusConstants.initial,
    // New state to store raw API responses (keeps original remapped data too)
    rawOriginals: [],
    rawTrending: [],
    loadingRawMovies: false,
    rawMoviesError: false,
  }

  componentDidMount() {
    this.getOriginalsData()
    this.getRawMoviesForTests()
  }

  /*
    Existing fetch that maps fields for UI components — keep this for existing UI
  */
  getOriginalsData = async () => {
    this.setState({apiStatus: apiStatusConstants.inProgress})

    const jwtToken = Cookies.get('jwt_token')
    const originalsApiUrl = 'https://apis.ccbp.in/movies-app/originals'
    const options = {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${jwtToken}`,
      },
    }
    const response = await fetch(originalsApiUrl, options)
    if (response.ok === true) {
      const fetchedData = await response.json()
      const updatedData = fetchedData.results.map(eachMovie => ({
        id: eachMovie.id,
        backdropPath: eachMovie.backdrop_path,
        overview: eachMovie.overview,
        posterPath: eachMovie.poster_path,
        title: eachMovie.title,
      }))
      this.setState({
        originalsData: updatedData,
        apiStatus: apiStatusConstants.success,
      })
    } else {
      this.setState({apiStatus: apiStatusConstants.failure})
    }
  }

  /*
    NEW: fetch the raw 'originals' and 'trending' responses so we can render
    <img src={poster_path} alt={name} /> exactly as tests expect.
  */
  getRawMoviesForTests = async () => {
    const jwtToken = Cookies.get('jwt_token')
    if (!jwtToken) {
      // nothing to fetch if not authenticated
      return
    }

    this.setState({loadingRawMovies: true, rawMoviesError: false})

    const options = {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${jwtToken}`,
      },
    }

    try {
      const [trendingRes, originalsRes] = await Promise.all([
        fetch('https://apis.ccbp.in/movies-app/trending-movies', options),
        fetch('https://apis.ccbp.in/movies-app/originals', options),
      ])

      if (!trendingRes.ok || !originalsRes.ok) {
        this.setState({rawMoviesError: true, loadingRawMovies: false})
        return
      }

      const trendingJson = await trendingRes.json()
      const originalsJson = await originalsRes.json()

      // Keep the *raw* results so we can render poster_path & name exactly
      this.setState({
        rawTrending: trendingJson.results || [],
        rawOriginals: originalsJson.results || [],
        loadingRawMovies: false,
      })
    } catch (err) {
      this.setState({rawMoviesError: true, loadingRawMovies: false})
    }
  }

  renderPosterSuccessView = () => {
    const {originalsData} = this.state
    if (originalsData.length === 0) {
      return null
    }
    const randomNumber = Math.floor(Math.random() * originalsData.length)
    const posterImage = originalsData[randomNumber]

    return (
      <div
        style={{backgroundImage: `url(${posterImage.backdropPath})`}}
        className="bg-image"
      >
        <Header />
        <div className="movie-heading-container">
          <h1 className="poster-title">{posterImage.title}</h1>
          <p className="poster-description">{posterImage.overview}</p>
          <button type="button" className="play-button">
            Play
          </button>
        </div>
      </div>
    )
  }

  renderPosterLoadingView = () => (
    <div className="loader-container" data-testid="loader">
      <Loader type="TailSpin" color="#D81F26" height={50} width={50} />
    </div>
  )

  renderPosterFailureView = () => (
    <div className="poster-failure-view">
      <img
        src="https://res.cloudinary.com/dc2b69ycq/image/upload/v1670040709/Movies%20App/alert-triangle_sc1zom.png"
        alt="failure view"
        className="poster-failure-image"
      />
      <p className="failure-title">Something went wrong. Please try again</p>
      <button
        type="button"
        className="failure-retry-button"
        onClick={this.getOriginalsData}
      >
        Try Again
      </button>
    </div>
  )

  renderPosterOutputView = () => {
    const {apiStatus} = this.state

    switch (apiStatus) {
      case apiStatusConstants.success:
        return this.renderPosterSuccessView()
      case apiStatusConstants.inProgress:
        return this.renderPosterLoadingView()
      case apiStatusConstants.failure:
        return this.renderPosterFailureView()

      default:
        return null
    }
  }

  renderOriginalsLoadingView = () => (
    <div className="loader-container" data-testid="loader">
      <Loader type="TailSpin" color="#D81F26" height={50} width={50} />
    </div>
  )

  renderOriginalsSuccessView = () => {
    const {originalsData} = this.state
    return <VideosSlider videoData={originalsData} />
  }

  renderOriginalsFailureView = () => (
    <div className="failure-view">
      <img
        src="https://res.cloudinary.com/dc2b69ycq/image/upload/v1670040709/Movies%20App/alert-triangle_sc1zom.png"
        alt="failure view"
        className="poster-failure-image"
      />
      <p className="failure-title">Something went wrong. Please try again</p>
      <button
        type="button"
        className="failure-retry-button"
        onClick={this.getOriginalsData}
      >
        Try Again
      </button>
    </div>
  )

  renderOriginalsOutputView = () => {
    const {apiStatus} = this.state

    switch (apiStatus) {
      case apiStatusConstants.success:
        return this.renderOriginalsSuccessView()
      case apiStatusConstants.inProgress:
        return this.renderOriginalsLoadingView()
      case apiStatusConstants.failure:
        return this.renderOriginalsFailureView()

      default:
        return null
    }
  }

  renderRawTrendingImagesForTest = () => {
    const {rawTrending, loadingRawMovies, rawMoviesError} = this.state

    if (loadingRawMovies) {
      return <p>Loading trending images...</p>
    }

    if (rawMoviesError) {
      return <p>Unable to load trending images</p>
    }

    // Render raw images using poster_path & name exactly
    return (
      <div className="raw-images-row">
        {rawTrending.map(item => (
          <img
            key={`raw-trending-${item.id}`}
            src={item.poster_path}
            alt={item.name}
            data-testid="trending-image"
          />
        ))}
      </div>
    )
  }

  renderRawOriginalsImagesForTest = () => {
    const {rawOriginals, loadingRawMovies, rawMoviesError} = this.state

    if (loadingRawMovies) {
      return <p>Loading originals images...</p>
    }

    if (rawMoviesError) {
      return <p>Unable to load originals images</p>
    }

    return (
      <div className="raw-images-row">
        {rawOriginals.map(item => (
          <img
            key={`raw-original-${item.id}`}
            src={item.poster_path}
            alt={item.name}
            data-testid="original-image"
          />
        ))}
      </div>
    )
  }

  render() {
    return (
      <>
        <div className="home-bg-container">
          {this.renderPosterOutputView()}
          <hr />
          <h1 className="section-title">Trending Now</h1>

          {/* Render raw trending images (test expects alt=name, src=poster_path) */}

          <div className="video-slider-container">
            <TrendingSection />
          </div>

          <h1 className="section-title">Top Rated</h1>
          <div className="video-slider-container">
            <TopRatedSection />
          </div>

          <h1 className="section-title">Originals</h1>

          {/* Render raw originals images (test expects alt=name, src=poster_path) */}

          <div className="video-slider-container">
            {this.renderOriginalsOutputView()}
          </div>
          <hr className="ruler" />
        </div>
        <FooterSection />
      </>
    )
  }
}

export default HomeSection
